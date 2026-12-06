import { Link } from "react-router-dom";
import {
  Pause,
  Play,
  Scissors,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatTime } from "../lib/format";
import { usePlayer } from "../store/player";
import { TrackThumb } from "./TrackThumb";

export function PlayerBar() {
  const currentTrack = usePlayer((state) => state.currentTrack);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const currentTime = usePlayer((state) => state.currentTime);
  const duration = usePlayer((state) => state.duration);
  const volume = usePlayer((state) => state.volume);
  const toggle = usePlayer((state) => state.toggle);
  const seek = usePlayer((state) => state.seek);
  const setVolume = usePlayer((state) => state.setVolume);

  if (!currentTrack) return null;

  const total = duration || currentTrack.duration || 0;
  const progress = total > 0 ? (currentTime / total) * 100 : 0;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-4">
      <div className="glass-card mx-auto max-w-6xl rounded-2xl px-3 py-2.5 shadow-2xl shadow-black/50 sm:px-4">
        <div className="flex items-center gap-3">
          <TrackThumb track={currentTrack} size="sm" showDuration={false} />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-semibold text-white">
                {currentTrack.title}
              </p>
            </div>
            <p className="truncate text-[11px] text-zinc-500">
              {currentTrack.artist || (currentTrack.source === "upload" ? "Upload" : "YouTube")}
            </p>
          </div>

          <div className="hidden min-w-0 flex-[2] items-center gap-2.5 sm:flex">
            <span className="mono w-10 text-right text-[11px] text-zinc-500">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={total || 0}
              step={0.05}
              value={Math.min(currentTime, total || 0)}
              onChange={(event) => seek(Number(event.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10"
              style={{
                background: `linear-gradient(to right, #8b5cf6 ${progress}%, var(--range-track, rgba(255,255,255,0.1)) ${progress}%)`,
              }}
              aria-label="Posisi playback"
            />
            <span className="mono w-10 text-[11px] text-zinc-500">
              {formatTime(total)}
            </span>
          </div>

          <button
            type="button"
            onClick={toggle}
            className="accent-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-950 shadow-lg shadow-violet-500/25 transition hover:brightness-110"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            )}
          </button>

          <div className="hidden items-center gap-1.5 md:flex">
            <button
              type="button"
              onClick={() => setVolume(volume > 0 ? 0 : 0.9)}
              className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/5 hover:text-white"
              aria-label={volume > 0 ? "Bisukan" : "Nyalakan suara"}
            >
              {volume > 0 ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(event) => setVolume(Number(event.target.value))}
              className="h-1 w-16 cursor-pointer appearance-none rounded-full bg-white/10"
              aria-label="Volume"
            />
          </div>

          <Link
            to={`/track/${currentTrack.id}`}
            className="btn btn-secondary hidden !px-2.5 !py-2 sm:inline-flex"
            title="Buka waveform editor"
          >
            <Scissors className="h-4 w-4" />
            <span className="hidden lg:inline">Potong</span>
          </Link>
        </div>

        <div className="mt-2 flex items-center gap-2 sm:hidden">
          <span className="mono text-[10px] text-zinc-500">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={total || 0}
            step={0.05}
            value={Math.min(currentTime, total || 0)}
            onChange={(event) => seek(Number(event.target.value))}
            className="h-1 w-full cursor-pointer appearance-none rounded-full"
            style={{
              background: `linear-gradient(to right, #8b5cf6 ${progress}%, var(--range-track, rgba(255,255,255,0.1)) ${progress}%)`,
            }}
            aria-label="Posisi playback"
          />
          <span className="mono text-[10px] text-zinc-500">{formatTime(total)}</span>
        </div>
      </div>
    </div>
  );
}
