import { createApp } from "./app.js";
import { config } from "./config.js";
import { initStorage, startCleanupLoop } from "./services/cleanup.js";
import { getVersion } from "./services/exec.js";
import { getYtdlpVersion, resolveYtdlpBinary } from "./services/ytdlp.js";

async function main(): Promise<void> {
  await initStorage();

  const [ffmpegVersion, ffprobeVersion, ytdlpVersion] = await Promise.all([
    getVersion(config.ffmpegPath, ["-version"]),
    getVersion(config.ffprobePath, ["-version"]),
    getYtdlpVersion(),
  ]);

  if (!ffmpegVersion) {
    console.warn(
      `[warn] FFmpeg tidak ditemukan (${config.ffmpegPath}). Semua fitur audio membutuhkan FFmpeg.`,
    );
  }
  if (!ffprobeVersion) {
    console.warn(
      `[warn] ffprobe tidak ditemukan (${config.ffprobePath}). Semua fitur audio membutuhkan ffprobe.`,
    );
  }
  if (!ytdlpVersion) {
    console.warn(
      `[warn] yt-dlp tidak ditemukan (${resolveYtdlpBinary()}). Jalankan "npm run setup:ytdlp" atau install manual.`,
    );
  }

  startCleanupLoop();

  const app = createApp();
  app.listen(config.port, config.host, () => {
    console.log(`\n  YTConvert siap di http://localhost:${config.port}`);
    console.log(`  Mode: ${process.env.NODE_ENV === "production" ? "production" : "development"}`);
    console.log(
      `  ffmpeg: ${ffmpegVersion?.slice(0, 40) ?? "TIDAK ADA"} | yt-dlp: ${ytdlpVersion ?? "TIDAK ADA"}`,
    );
    console.log(`  Batas durasi: ${Math.round(config.maxTrackSeconds / 60)} menit`);
    console.log(
      `  File sementara: track ${Math.round(config.trackTtlMs / 60_000)} menit, potongan ${Math.round(config.trimTtlMs / 60_000)} menit\n`,
    );
  });
}

main().catch((error) => {
  console.error("Gagal menjalankan server:", error);
  process.exit(1);
});
