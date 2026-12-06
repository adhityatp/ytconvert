import { Link } from "react-router-dom";
import {
  Clock3,
  Download,
  Pause,
  Play,
  Scissors,
  Trash2,
  UploadCloud,
  Youtube,
} from "lucide-react";
import { useState } from "react";
import type { Track } from "../../../shared/types";
import { api, downloadUrl } from "../lib/api";
import { formatBytes, formatExpiry, formatTime } from "../lib/format";
import { usePlayer } from "../store/player";
import { toast } from "../store/toast";
import { TrackThumb } from "./TrackThumb";

export function TrackCard({
  track,
  onDeleted,
}: {
  track: Track;
  onDeleted?: () => void;
}) {
  const currentTrack = usePlayer((state) => state.currentTrack);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const playTrack = usePlayer((state) => state.playTrack);
  const toggle = usePlayer((state) => state.toggle);
  const clear = usePlayer((state) => state.clear);
  const [deleting, setDeleting] = useState(false);

  const isCurrent = currentTrack?.id === track.id;
  const playing = isCurrent && isPlaying;

  const handlePlay = () => {
    if (isCurrent) {
      toggle();
    } else {
      void playTrack(track);
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        `Hapus "${track.title}" dari sesi ini? File akan dihapus permanen.`,
      )
    ) {
      return;
    }
    setDeleting(true);
    try {
      await api.deleteTrack(track.id);
      clear(track.id);
      toast.success("Track dihapus.");
      onDeleted?.();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal menghapus track.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="glass-card group rounded-2xl p-3 transition hover:border-white/15 hover:bg-white/[0.05] sm:p-4">
      <div className="flex items-start gap-3 sm:items-center">
        <button
          type="button"
          onClick={handlePlay}
          className="group/thumb relative shrink-0 overflow-hidden rounded-2xl focus-ring"
          aria-label={playing ? "Pause" : "Play"}
        >
          <TrackThumb track={track} size="lg" />
          <span
            className={`absolute inset-0 flex items-center justify-center rounded-2xl bg-black/45 transition ${
              playing ? "opacity-100" : "opacity-0 group-hover/thumb:opacity-100"
            }`}
          >
            {playing ? (
              <Pause className="h-5 w-5 fill-white text-white" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
            )}
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link
              to={`/track/${track.id}`}
              className="focus-ring line-clamp-1 rounded text-sm font-semibold text-white transition hover:text-violet-200 sm:text-[15px]"
              title={track.title}
            >
              {track.title}
            </Link>
            <span
              className={`flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                track.source === "youtube"
                  ? "border-rose-400/20 bg-rose-500/10 text-rose-200"
                  : "border-cyan-400/20 bg-cyan-500/10 text-cyan-200"
              }`}
            >
              {track.source === "youtube" ? (
                <Youtube className="h-3 w-3" />
              ) : (
                <UploadCloud className="h-3 w-3" />
              )}
              {track.source === "youtube" ? "YouTube" : "Upload"}
            </span>
          </div>

          <p className="mt-0.5 line-clamp-1 text-[11px] text-zinc-500">
            {track.artist || "Tanpa artis"}
          </p>

          <div className="mono mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-zinc-500 sm:text-[11px]">
            <span>{formatTime(track.duration)}</span>
            <span className="text-zinc-700">•</span>
            <span>{formatBytes(track.sizeBytes)}</span>
            {track.bitrate && (
              <>
                <span className="text-zinc-700">•</span>
                <span>{Math.round(track.bitrate / 1000)} kbps</span>
              </>
            )}
            <span className="text-zinc-700">•</span>
            <span className="flex items-center gap-1 text-amber-200/60">
              <Clock3 className="h-3 w-3" />
              {formatExpiry(track.expiresAt)}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <Link
            to={`/track/${track.id}`}
            className="btn btn-secondary !rounded-xl !px-2.5 !py-2 sm:!px-3"
            title="Buka waveform editor"
          >
            <Scissors className="h-4 w-4" />
            <span className="hidden md:inline">Potong</span>
          </Link>
          <a
            href={downloadUrl(track.id)}
            className="btn btn-secondary !rounded-xl !px-2.5 !py-2 sm:!px-3"
            title="Unduh MP3 full"
          >
            <Download className="h-4 w-4" />
            <span className="hidden lg:inline">MP3</span>
          </a>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="btn btn-ghost !rounded-xl !px-2.5 !py-2 text-zinc-500 hover:!text-rose-300"
            title="Hapus track"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
