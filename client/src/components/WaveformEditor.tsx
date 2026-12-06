import {
  AudioWaveform,
  Check,
  Clock3,
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  SkipBack,
  SkipForward,
  Waves,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import RegionsPlugin, {
  type Region,
} from "wavesurfer.js/dist/plugins/regions.js";
import type { Job, Track, TrimResult } from "../../../shared/types";
import { useJob } from "../hooks/useJob";
import { api, audioUrl, downloadUrl } from "../lib/api";
import { formatTime, formatTimePrecise } from "../lib/format";
import { getAudioElement } from "../store/player";
import { useTheme, type Theme } from "../store/theme";
import { toast } from "../store/toast";
import { JobProgress } from "./JobProgress";
import { TimeField } from "./TimeField";

const MIN_CLIP = 0.5;

function waveformColors(theme: Theme): {
  wave: string;
  cursor: string;
  region: string;
} {
  return theme === "light"
    ? {
        wave: "rgba(71, 85, 105, 0.28)",
        cursor: "#334155",
        region: "rgba(124, 58, 237, 0.16)",
      }
    : {
        wave: "rgba(148, 163, 184, 0.24)",
        cursor: "#f4f4f5",
        region: "rgba(139, 92, 246, 0.18)",
      };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function triggerDownload(trim: TrimResult): void {
  const anchor = document.createElement("a");
  anchor.href = trim.downloadUrl;
  anchor.download = trim.fileName;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export function WaveformEditor({ track }: { track: Track }) {
  const theme = useTheme((state) => state.theme);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const containerRef = useRef<HTMLDivElement>(null);
  const waveSurferRef = useRef<WaveSurfer | null>(null);
  const regionsRef = useRef<RegionsPlugin | null>(null);
  const regionRef = useRef<Region | null>(null);
  const selectionRef = useRef({ start: 0, end: track.duration });

  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [duration, setDuration] = useState(track.duration);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selection, setSelection] = useState({
    start: 0,
    end: track.duration,
  });

  const [trimJobId, setTrimJobId] = useState<string | null>(null);
  const [lastTrim, setLastTrim] = useState<TrimResult | null>(null);

  const applySelection = useCallback((start: number, end: number) => {
    const total = duration || selectionRef.current.end;
    const safeStart = clamp(start, 0, Math.max(0, total - MIN_CLIP));
    const safeEnd = clamp(
      end,
      Math.min(total, safeStart + MIN_CLIP),
      total,
    );
    selectionRef.current = { start: safeStart, end: safeEnd };
    setSelection({ start: safeStart, end: safeEnd });
    regionRef.current?.setOptions({ start: safeStart, end: safeEnd });
  }, [duration]);

  const handleTrimSettled = useCallback((job: Job) => {
    if (job.status === "ready" && job.trim) {
      setLastTrim(job.trim);
      setTrimJobId(null);
      triggerDownload(job.trim);
      toast.success("Potongan MP3 berhasil dibuat dan sedang diunduh.");
    } else if (job.status === "error") {
      toast.error(job.error || "Gagal memotong audio.");
    }
  }, []);

  const { job: trimJob, error: trimPollError } = useJob(
    trimJobId,
    handleTrimSettled,
  );

  const trimBusy =
    trimJob?.status === "queued" ||
    trimJob?.status === "downloading" ||
    trimJob?.status === "processing";

  // Set up wavesurfer against the shared audio element.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const audio = getAudioElement();
    audio.pause();
    setReady(false);
    setLoadError(null);

    const regions = RegionsPlugin.create();
    const colors = waveformColors(themeRef.current);
    const gradientCanvas = document.createElement("canvas");
    const context = gradientCanvas.getContext("2d");
    let progressColor: string | CanvasGradient = "#a78bfa";
    if (context) {
      const gradient = context.createLinearGradient(0, 0, 1200, 0);
      gradient.addColorStop(0, "#8b5cf6");
      gradient.addColorStop(0.5, "#818cf8");
      gradient.addColorStop(1, "#22d3ee");
      progressColor = gradient;
    }

    const ws = WaveSurfer.create({
      container,
      media: audio,
      url: audioUrl(track.id),
      peaks: [track.peaks],
      duration: track.duration,
      height: 168,
      waveColor: colors.wave,
      progressColor,
      cursorColor: colors.cursor,
      cursorWidth: 2,
      barWidth: 2,
      barGap: 2,
      barRadius: 2,
      barMinHeight: 1,
      normalize: true,
      fillParent: true,
      hideScrollbar: true,
      interact: true,
      dragToSeek: true,
      autoScroll: false,
      plugins: [regions],
    });

    waveSurferRef.current = ws;
    regionsRef.current = regions;

    const total = track.duration;

    const unsubscribers: Array<() => void> = [];

    unsubscribers.push(
      ws.on("ready", () => {
        const loadedDuration = ws.getDuration() || total;
        setReady(true);
        setDuration(loadedDuration);
        setLoadError(null);
        selectionRef.current = { start: 0, end: loadedDuration };
        setSelection({ start: 0, end: loadedDuration });

        const region = regions.addRegion({
          id: "selection",
          start: 0,
          end: loadedDuration,
          color: waveformColors(themeRef.current).region,
          drag: false,
          resize: true,
          minLength: MIN_CLIP,
        });
        regionRef.current = region;
      }),
    );

    unsubscribers.push(
      ws.on("timeupdate", (time) => setCurrentTime(time)),
      ws.on("play", () => setIsPlaying(true)),
      ws.on("pause", () => setIsPlaying(false)),
      ws.on("finish", () => setIsPlaying(false)),
      ws.on("error", (error) => {
        setLoadError(error?.message || "Gagal memuat audio.");
      }),
    );

    unsubscribers.push(
      regions.on("region-update", (region) => {
        if (region.id !== "selection") return;
        selectionRef.current = { start: region.start, end: region.end };
        setSelection({ start: region.start, end: region.end });
      }),
    );

    unsubscribers.push(
      regions.on("region-updated", (region) => {
        if (region.id !== "selection") return;
        selectionRef.current = { start: region.start, end: region.end };
        setSelection({ start: region.start, end: region.end });
      }),
    );

    unsubscribers.push(
      regions.on("region-clicked", (region, event) => {
        if (region.id !== "selection" || !region.element) return;
        const rect = region.element.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = clamp((event.clientX - rect.left) / rect.width, 0, 1);
        ws.setTime(region.start + ratio * (region.end - region.start));
      }),
    );

    return () => {
      unsubscribers.forEach((unsubscribe) => {
        try {
          unsubscribe();
        } catch {
          // The plugin may already be destroyed.
        }
      });
      regionRef.current = null;
      regionsRef.current = null;
      waveSurferRef.current = null;
      ws.destroy();
      audio.pause();
    };
  }, [track.id, track.duration, track.peaks]);

  // Keep the waveform canvas readable when the theme changes without
  // destroying the current selection/playback state.
  useEffect(() => {
    const wavesurfer = waveSurferRef.current;
    if (!wavesurfer) return;
    const colors = waveformColors(theme);
    wavesurfer.setOptions({
      waveColor: colors.wave,
      cursorColor: colors.cursor,
    });
    regionRef.current?.setOptions({ color: colors.region });
  }, [theme]);

  const togglePlay = useCallback(() => {
    const ws = waveSurferRef.current;
    if (!ws || !ready) return;
    if (ws.isPlaying()) {
      ws.pause();
    } else {
      if (ws.getCurrentTime() >= duration - 0.05) ws.setTime(0);
      void ws.play().catch(() => undefined);
    }
  }, [ready, duration]);

  const previewSelection = useCallback(() => {
    if (!ready) return;
    const region = regionRef.current;
    if (!region) return;
    const { start, end } = selectionRef.current;
    if (end - start < MIN_CLIP) return;
    region.play(true);
  }, [ready]);

  const markStart = useCallback(() => {
    const ws = waveSurferRef.current;
    if (!ws || !ready) return;
    let start = Math.min(ws.getCurrentTime(), duration - MIN_CLIP);
    let end = Math.max(selectionRef.current.end, start + MIN_CLIP);
    if (end > duration) {
      end = duration;
      start = Math.max(0, end - MIN_CLIP);
    }
    applySelection(start, end);
  }, [ready, duration, applySelection]);

  const markEnd = useCallback(() => {
    const ws = waveSurferRef.current;
    if (!ws || !ready) return;
    let end = Math.max(ws.getCurrentTime(), MIN_CLIP);
    let start = Math.min(selectionRef.current.start, end - MIN_CLIP);
    if (start < 0) {
      start = 0;
      end = Math.max(MIN_CLIP, Math.min(duration, end));
    }
    applySelection(start, end);
  }, [ready, duration, applySelection]);

  const resetSelection = useCallback(() => {
    if (!ready) return;
    applySelection(0, duration);
    waveSurferRef.current?.setTime(0);
  }, [ready, duration, applySelection]);

  const seekBy = useCallback(
    (delta: number) => {
      const ws = waveSurferRef.current;
      if (!ws || !ready) return;
      ws.setTime(clamp(ws.getCurrentTime() + delta, 0, duration));
    },
    [ready, duration],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          'input, textarea, select, button, [contenteditable="true"]',
        )
      ) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        togglePlay();
      } else if (event.key.toLowerCase() === "i") {
        event.preventDefault();
        markStart();
      } else if (event.key.toLowerCase() === "o") {
        event.preventDefault();
        markEnd();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        seekBy(event.shiftKey ? -5 : -1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        seekBy(event.shiftKey ? 5 : 1);
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [togglePlay, markStart, markEnd, seekBy]);

  const downloadSelected = async () => {
    if (!ready || trimBusy) return;
    const { start, end } = selectionRef.current;
    if (end - start < MIN_CLIP) {
      toast.error("Potongan minimal 0,5 detik.");
      return;
    }

    setLastTrim(null);
    setTrimJobId(null);
    try {
      const { job } = await api.createTrim(track.id, start, end);
      setTrimJobId(job.id);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal memulai pemotongan.",
      );
    }
  };

  const ticks = Array.from({ length: 7 }, (_, index) =>
    formatTime((duration * index) / 6),
  );

  const selectionDuration = Math.max(0, selection.end - selection.start);
  const progressPercent =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-3xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
              <Waves className="h-4 w-4" />
            </span>
            Waveform Editor
            {!ready && !loadError && (
              <span className="ml-1 flex items-center gap-1 text-[11px] font-normal text-zinc-500">
                <Loader2 className="h-3 w-3 animate-spin" /> memuat...
              </span>
            )}
          </div>
          <div className="mono flex items-center gap-1.5 rounded-full border border-white/10 bg-black/25 px-3 py-1 text-[11px] text-zinc-300">
            <Clock3 className="h-3 w-3 text-violet-300" />
            {formatTime(currentTime)} / {formatTime(duration)}
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a14] px-3 py-4">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.10),transparent_65%)]" />
          <div ref={containerRef} className="relative w-full" />
          {!ready && !loadError && (
            <div className="absolute inset-3 flex items-center justify-center rounded-xl bg-black/20">
              <div className="w-full space-y-2 px-2">
                <div className="skeleton h-2 w-full rounded-full" />
                <div className="skeleton h-2 w-5/6 rounded-full" />
                <div className="skeleton h-2 w-2/3 rounded-full" />
              </div>
            </div>
          )}
          {loadError && (
            <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/70 px-6 text-center text-xs text-rose-200">
              {loadError}
            </div>
          )}

          <div className="relative mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="accent-gradient h-full rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="mono mt-2 flex justify-between px-0.5 text-[10px] text-zinc-600">
          {ticks.map((tick, index) => (
            <span key={index}>{tick}</span>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            disabled={!ready}
            className="btn btn-primary !rounded-xl !px-4 !py-2.5"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
            {isPlaying ? "Pause" : "Play"}
          </button>

          <button
            type="button"
            onClick={previewSelection}
            disabled={!ready}
            className="btn btn-secondary !rounded-xl"
            title="Putar hanya bagian yang dipilih"
          >
            <SkipForward className="h-4 w-4" />
            Preview Selection
          </button>

          <div className="mx-1 hidden h-6 w-px bg-white/10 sm:block" />

          <button
            type="button"
            onClick={markStart}
            disabled={!ready}
            className="btn btn-secondary !rounded-xl"
            title="Tandai posisi saat ini sebagai awal (I)"
          >
            <SkipBack className="h-4 w-4 text-violet-300" />
            Mark Start
          </button>
          <button
            type="button"
            onClick={markEnd}
            disabled={!ready}
            className="btn btn-secondary !rounded-xl"
            title="Tandai posisi saat ini sebagai akhir (O)"
          >
            <SkipForward className="h-4 w-4 text-cyan-300" />
            Mark End
          </button>
          <button
            type="button"
            onClick={resetSelection}
            disabled={!ready}
            className="btn btn-ghost !rounded-xl"
            title="Kembalikan ke durasi penuh"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>

          <div className="ml-auto hidden items-center gap-1.5 text-[10px] text-zinc-600 lg:flex">
            <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5">
              Space
            </kbd>
            play
            <kbd className="ml-1 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5">
              I
            </kbd>
            start
            <kbd className="ml-1 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5">
              O
            </kbd>
            end
          </div>
        </div>
      </div>

      <div className="glass-card rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
          <TimeField
            label="Start Time"
            tone="start"
            value={selection.start}
            max={Math.max(0, duration - MIN_CLIP)}
            onCommit={(value) => applySelection(value, selection.end)}
          />
          <TimeField
            label="End Time"
            tone="end"
            value={selection.end}
            min={MIN_CLIP}
            max={duration}
            onCommit={(value) => applySelection(selection.start, value)}
          />

          <div className="flex min-w-[150px] flex-col justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Durasi seleksi
            </span>
            <span className="mono accent-text text-xl font-bold">
              {formatTimePrecise(selectionDuration)}
            </span>
            <span className="mono text-[10px] text-zinc-600">
              {formatTime(selection.start)} – {formatTime(selection.end)}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={downloadSelected}
            disabled={!ready || trimBusy}
            className="btn btn-primary flex-1 !rounded-xl !py-3 text-sm"
          >
            {trimBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Scissors className="h-4 w-4" />
            )}
            {trimBusy
              ? `Memotong... ${Math.round(trimJob?.progress ?? 0)}%`
              : "Download Selected MP3"}
          </button>
          <a
            href={downloadUrl(track.id)}
            className="btn btn-secondary !rounded-xl !py-3"
          >
            <Download className="h-4 w-4" />
            Download Full MP3
          </a>
        </div>

        {(trimJob || trimPollError) && (
          <div className="mt-3">
            <JobProgress
              job={trimJob}
              error={trimPollError}
              compact
              onDismiss={
                trimJob?.status === "error" ? () => setTrimJobId(null) : undefined
              }
            />
          </div>
        )}

        {lastTrim && (
          <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400/20">
              <Check className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="font-semibold">Potongan MP3 sedang diunduh.</p>
              <p className="mono mt-0.5 text-[10px] text-emerald-200/70">
                {formatTimePrecise(lastTrim.start)} –{" "}
                {formatTimePrecise(lastTrim.end)} · {lastTrim.fileName}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-[11px] leading-relaxed text-zinc-500">
        <p className="flex items-center gap-2 font-semibold text-zinc-400">
          <AudioWaveform className="h-3.5 w-3.5 text-violet-300" />
          Cara pakai
        </p>
        <p className="mt-1.5">
          Geser dua handle di waveform untuk memilih bagian, atau gunakan{" "}
          <span className="text-zinc-300">Mark Start / Mark End</span> saat audio
          diputar. Klik waveform untuk seek,{" "}
          <span className="text-zinc-300">Preview Selection</span> memutar hanya
          bagian terpilih. Input waktu mendukung format{" "}
          <span className="mono text-zinc-300">mm:ss.mmm</span>.
        </p>
      </div>
    </div>
  );
}
