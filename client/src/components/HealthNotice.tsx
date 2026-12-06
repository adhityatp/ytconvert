import { TriangleAlert } from "lucide-react";
import { useHealth } from "../hooks/useHealth";

export function HealthNotice() {
  const health = useHealth();

  if (!health || health.ok) return null;

  const missing: string[] = [];
  if (!health.ffmpeg.available) missing.push("FFmpeg");
  if (!health.ffprobe.available) missing.push("ffprobe");
  if (!health.ytdlp.available) missing.push("yt-dlp");

  if (missing.length === 0) return null;

  return (
    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="leading-relaxed">
        <p className="font-semibold">Tool belum lengkap: {missing.join(", ")}.</p>
        <p className="mt-1 text-amber-100/75">
          {missing.includes("yt-dlp")
            ? 'Jalankan "npm run setup:ytdlp" untuk memasang yt-dlp. '
            : ""}
          {missing.includes("FFmpeg")
            ? "Pasang FFmpeg (contoh: apt install ffmpeg). "
            : ""}
          Fitur upload file tetap bisa digunakan tanpa yt-dlp.
        </p>
      </div>
    </div>
  );
}
