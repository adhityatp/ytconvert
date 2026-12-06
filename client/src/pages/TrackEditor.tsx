import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Clock3,
  Download,
  Loader2,
  Scissors,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { Track } from "../../../shared/types";
import { PlayerBar } from "../components/PlayerBar";
import { SiteHeader } from "../components/SiteHeader";
import { TrackThumb } from "../components/TrackThumb";
import { WaveformEditor } from "../components/WaveformEditor";
import { api, downloadUrl } from "../lib/api";
import {
  formatBytes,
  formatExpiry,
  formatTime,
} from "../lib/format";
import { usePlayer } from "../store/player";
import { toast } from "../store/toast";

export function TrackEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const adoptTrack = usePlayer((state) => state.adoptTrack);
  const clear = usePlayer((state) => state.clear);

  const [track, setTrack] = useState<Track | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) {
      setError("Track tidak ditemukan.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .getTrack(id)
      .then((data) => {
        if (cancelled) return;
        setTrack(data.track);
        adoptTrack(data.track);
      })
      .catch((cause) => {
        if (cancelled) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Track tidak ditemukan atau sudah kedaluwarsa.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, adoptTrack]);

  const handleDelete = async () => {
    if (!track) return;
    if (
      !window.confirm(
        `Hapus "${track.title}"? File audio akan dihapus dari server.`,
      )
    ) {
      return;
    }
    setDeleting(true);
    try {
      await api.deleteTrack(track.id);
      clear(track.id);
      toast.success("Track dihapus.");
      navigate("/");
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Gagal menghapus track.",
      );
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen pb-28">
      <SiteHeader />

      <main className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 sm:pt-8">
        <Link
          to="/"
          className="focus-ring inline-flex items-center gap-2 rounded-lg text-xs font-medium text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke sesi
        </Link>

        {loading ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-4">
              <div className="skeleton h-20 w-20 rounded-2xl" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-2/3 rounded" />
                <div className="skeleton h-3 w-1/3 rounded" />
              </div>
            </div>
            <div className="glass-card h-64 rounded-3xl" />
          </div>
        ) : error || !track ? (
          <div className="glass-card mt-6 flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300">
              <AlertCircle className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-base font-bold text-white">
              Audio tidak tersedia
            </h1>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-zinc-500">
              {error ||
                "Track mungkin sudah kedaluwarsa karena file hanya disimpan sementara."}
            </p>
            <Link to="/" className="btn btn-primary mt-5 !rounded-xl">
              Kembali ke beranda
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
              <TrackThumb track={track} size="xl" showDuration={false} />

              <div className="min-w-0 flex-1">
                <h1 className="line-clamp-2 text-xl font-bold leading-tight text-white sm:text-2xl">
                  {track.title}
                </h1>
                <p className="mt-1 text-xs text-zinc-400">
                  {track.artist || "Tanpa artis"}
                </p>
                <div className="mono mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-zinc-500">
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
                    sisa {formatExpiry(track.expiresAt)}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={downloadUrl(track.id)}
                  className="btn btn-secondary !rounded-xl"
                >
                  <Download className="h-4 w-4" />
                  <span className="hidden sm:inline">MP3 Full</span>
                </a>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="btn btn-ghost !rounded-xl text-zinc-500 hover:!text-rose-300"
                  title="Hapus track"
                >
                  {deleting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-xl border border-violet-400/15 bg-violet-500/[0.07] px-3.5 py-2 text-[11px] text-violet-100/80">
              <Scissors className="h-3.5 w-3.5 shrink-0 text-violet-300" />
              Pilih rentang pada waveform, lalu unduh potongan MP3. File asli
              tetap utuh dan bisa diunduh penuh kapan saja.
            </div>

            <div className="mt-5">
              <WaveformEditor track={track} />
            </div>
          </>
        )}
      </main>

      <PlayerBar />
    </div>
  );
}
