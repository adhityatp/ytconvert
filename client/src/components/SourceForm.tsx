import {
  ClipboardPaste,
  FileAudio,
  Link2,
  Loader2,
  UploadCloud,
  X,
  Youtube,
} from "lucide-react";
import { useRef, useState } from "react";
import type { Job } from "../../../shared/types";
import { api, uploadAudio } from "../lib/api";
import { formatBytes } from "../lib/format";
import { toast } from "../store/toast";

type Mode = "url" | "upload";

export function SourceForm({
  onJobCreated,
}: {
  onJobCreated: (job: Job) => void;
}) {
  const [mode, setMode] = useState<Mode>("url");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);

  const submitUrl = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!url.trim() || submitting) return;

    setSubmitting(true);
    try {
      const { job } = await api.createFromYouTube(url.trim());
      onJobCreated(job);
      setUrl("");
      toast.info("URL diterima. Audio sedang diproses...");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal memproses URL.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        setUrl(text.trim());
      } else {
        toast.error("Clipboard kosong.");
      }
    } catch {
      toast.error(
        "Tidak bisa membaca clipboard. Tempel URL secara manual (Ctrl+V).",
      );
    }
  };

  const pickFile = (next: File | null) => {
    if (!next) {
      setFile(null);
      return;
    }
    if (next.size > 100 * 1024 * 1024) {
      toast.error("Ukuran file melebihi 100 MB.");
      return;
    }
    setFile(next);
  };

  const submitUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file || submitting) return;

    setSubmitting(true);
    setUploadPercent(0);
    try {
      const { job } = await uploadAudio(file, setUploadPercent);
      onJobCreated(job);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.info("File terunggah. Audio sedang diproses...");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal mengunggah file.",
      );
    } finally {
      setSubmitting(false);
      setUploadPercent(null);
    }
  };

  return (
    <div className="glass-card glow-ring rounded-3xl p-2.5 sm:p-3">
      <div className="mb-2.5 flex gap-1 rounded-2xl bg-black/30 p-1">
        <button
          type="button"
          onClick={() => setMode("url")}
          className={`focus-ring flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${
            mode === "url"
              ? "bg-white/[0.09] text-white shadow-sm"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Youtube className="h-4 w-4" />
          URL YouTube
        </button>
        <button
          type="button"
          onClick={() => setMode("upload")}
          className={`focus-ring flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${
            mode === "upload"
              ? "bg-white/[0.09] text-white shadow-sm"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <UploadCloud className="h-4 w-4" />
          Upload File
        </button>
      </div>

      {mode === "url" ? (
        <form onSubmit={submitUrl} className="p-1.5 sm:p-2">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="input-shell flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-3.5 py-3">
              <Link2 className="h-4 w-4 shrink-0 text-zinc-500" />
              <input
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-600"
                spellCheck={false}
                autoComplete="off"
                aria-label="URL YouTube"
              />
              {url && (
                <button
                  type="button"
                  onClick={() => setUrl("")}
                  className="rounded-md p-1 text-zinc-500 transition hover:bg-white/5 hover:text-white"
                  aria-label="Hapus URL"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={pasteFromClipboard}
                className="hidden shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white sm:flex"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                Tempel
              </button>
            </div>
            <button
              type="submit"
              disabled={!url.trim() || submitting}
              className="btn btn-primary shrink-0 !rounded-xl !px-5 !py-3"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Youtube className="h-4 w-4" />
              )}
              Ambil Audio
            </button>
          </div>
          <p className="px-1 pt-2.5 text-[11px] leading-relaxed text-zinc-500">
            Mendukung video tunggal YouTube, Shorts, dan YouTube Music. Playlist
            tidak diproses.
          </p>
        </form>
      ) : (
        <form onSubmit={submitUpload} className="p-1.5 sm:p-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp3,.wav,.m4a,.mp4,.aac,.ogg,.oga,.opus,.flac,.webm,audio/*,video/mp4,video/webm"
            className="hidden"
            onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
          />

          {file ? (
            <div className="flex items-center gap-3 rounded-2xl border border-violet-400/25 bg-violet-500/10 p-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-200">
                <FileAudio className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {file.name}
                </p>
                <p className="text-[11px] text-zinc-400">
                  {formatBytes(file.size)}
                </p>
                {uploadPercent !== null && (
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="accent-gradient h-full rounded-full transition-all"
                      style={{ width: `${Math.max(3, uploadPercent)}%` }}
                    />
                  </div>
                )}
              </div>
              {!submitting && (
                <button
                  type="button"
                  onClick={() => pickFile(null)}
                  className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/5 hover:text-white"
                  aria-label="Hapus file"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragEnter={(event) => {
                event.preventDefault();
                dragDepth.current += 1;
                setDragging(true);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => {
                event.preventDefault();
                dragDepth.current -= 1;
                if (dragDepth.current <= 0) {
                  dragDepth.current = 0;
                  setDragging(false);
                }
              }}
              onDrop={(event) => {
                event.preventDefault();
                dragDepth.current = 0;
                setDragging(false);
                pickFile(event.dataTransfer.files?.[0] ?? null);
              }}
              className={`focus-ring flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-8 transition ${
                dragging
                  ? "border-violet-400/70 bg-violet-500/10"
                  : "border-white/15 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04]"
              }`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.06] text-violet-200">
                <UploadCloud className="h-5 w-5" />
              </span>
              <span className="text-sm font-semibold text-white">
                Tarik file audio ke sini
              </span>
              <span className="text-[11px] text-zinc-500">
                atau klik untuk memilih file · MP3, WAV, M4A, FLAC, OGG (maks. 100 MB)
              </span>
            </button>
          )}

          <div className="mt-2.5 flex items-center justify-between gap-3 px-1">
            <p className="text-[11px] text-zinc-500">
              File akan dikonversi ke MP3 bila diperlukan.
            </p>
            <button
              type="submit"
              disabled={!file || submitting}
              className="btn btn-primary shrink-0 !rounded-xl !px-5 !py-2.5"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UploadCloud className="h-4 w-4" />
              )}
              Proses File
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
