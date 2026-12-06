import { AudioWaveform, AlertTriangle, Music2 } from "lucide-react";
import type { Track } from "../../../shared/types";
import { TrackCard } from "./TrackCard";

export function TrackList({
  tracks,
  loading,
  error,
  onRefresh,
}: {
  tracks: Track[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}) {
  return (
    <section className="mt-10">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">Sesi ini</h2>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            File tersimpan sementara dan otomatis dihapus.
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-400">
          {tracks.length} audio
        </span>
      </div>

      {error && (
        <div className="mb-3 flex items-start gap-2 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="flex-1">{error}</div>
          <button
            type="button"
            onClick={onRefresh}
            className="font-semibold underline underline-offset-2"
          >
            Coba lagi
          </button>
        </div>
      )}

      {loading && tracks.length === 0 ? (
        <div className="space-y-2.5">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="glass-card flex items-center gap-3 rounded-2xl p-4"
            >
              <div className="skeleton h-16 w-16 rounded-2xl" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-3.5 w-2/3 rounded" />
                <div className="skeleton h-2.5 w-1/3 rounded" />
                <div className="skeleton h-2.5 w-1/2 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : tracks.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
          <div className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-violet-500/20 to-cyan-400/10">
            <AudioWaveform className="h-7 w-7 text-violet-200" />
          </div>
          <h3 className="text-sm font-semibold text-white">
            Belum ada audio di sesi ini
          </h3>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-zinc-500">
            Tempel URL YouTube atau upload file audio di atas. Setelah diproses,
            waveform editor akan terbuka otomatis.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-zinc-500">
            <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">
              <Music2 className="h-3 w-3 text-violet-300" /> Paste URL
            </span>
            <span className="text-zinc-700">→</span>
            <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">
              <AudioWaveform className="h-3 w-3 text-cyan-300" /> Drag marker
            </span>
            <span className="text-zinc-700">→</span>
            <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">
              Download MP3
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {tracks.map((track) => (
            <TrackCard key={track.id} track={track} onDeleted={onRefresh} />
          ))}
        </div>
      )}
    </section>
  );
}
