import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
} from "lucide-react";
import type { Job } from "../../../shared/types";

export function JobProgress({
  job,
  error,
  onDismiss,
  compact = false,
}: {
  job: Job | null;
  error?: string | null;
  onDismiss?: () => void;
  compact?: boolean;
}) {
  if (!job && !error) return null;

  const status = error ? "error" : (job?.status ?? "queued");
  const isDone = status === "ready";
  const isError = status === "error";
  const active = !isDone && !isError;
  const progress = Math.max(0, Math.min(100, job?.progress ?? 0));

  return (
    <div
      className={`glass-card relative overflow-hidden rounded-2xl ${compact ? "px-3 py-2.5" : "px-4 py-4"}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
            isDone
              ? "bg-emerald-500/15 text-emerald-300"
              : isError
                ? "bg-rose-500/15 text-rose-300"
                : "bg-violet-500/15 text-violet-300"
          }`}
        >
          {isDone ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : isError ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <p className="truncate text-sm font-semibold text-white">
              {isError
                ? "Terjadi kesalahan"
                : isDone
                  ? "Selesai"
                  : job?.message || "Memproses..."}
            </p>
            {active && (
              <span className="mono shrink-0 text-xs font-semibold text-violet-200">
                {Math.round(progress)}%
              </span>
            )}
            {onDismiss && (isDone || isError) && (
              <button
                type="button"
                onClick={onDismiss}
                className="rounded-lg p-1 text-zinc-500 transition hover:bg-white/5 hover:text-white"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {active && (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className="accent-gradient h-full rounded-full transition-[width] duration-500 ease-out"
                style={{ width: `${Math.max(3, progress)}%` }}
              />
            </div>
          )}

          {isError && (
            <p className="mt-1 text-xs leading-relaxed text-rose-200/85">
              {error || job?.error || "Gagal memproses audio."}
            </p>
          )}

          {isDone && !compact && (
            <p className="mt-1 text-xs text-zinc-400">
              {job?.kind === "trim" ? "Potongan MP3 siap diunduh." : "Audio siap dipotong."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
