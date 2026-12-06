import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * Resolves to the project root both in development (server/src) and
 * production (server/dist).
 */
export const projectRoot = path.resolve(currentDir, "../..");

try {
  process.loadEnvFile(path.join(projectRoot, ".env"));
} catch {
  // .env is optional
}

function readInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

function readPath(name: string, fallback: string): string {
  const raw = process.env[name];
  if (!raw) return fallback;
  return path.isAbsolute(raw) ? raw : path.resolve(projectRoot, raw);
}

export const config = {
  port: readInt("PORT", 3000),
  host: process.env.HOST || "0.0.0.0",
  dataDir: readPath("DATA_DIR", path.join(projectRoot, "storage")),
  trackTtlMs: readInt("TRACK_TTL_MINUTES", 120) * 60_000,
  trimTtlMs: readInt("TRIM_TTL_MINUTES", 30) * 60_000,
  maxTrackSeconds: readInt("MAX_TRACK_MINUTES", 120) * 60,
  maxUploadBytes: readInt("MAX_UPLOAD_MB", 100) * 1024 * 1024,
  maxConcurrentJobs: Math.max(1, readInt("MAX_CONCURRENT_JOBS", 2)),
  ytdlpPath: readPath("YTDLP_PATH", path.join(projectRoot, "bin/yt-dlp")),
  ffmpegPath: process.env.FFMPEG_PATH || "ffmpeg",
  ffprobePath: process.env.FFPROBE_PATH || "ffprobe",
  cookiesFile: process.env.YTDLP_COOKIES_FILE
    ? readPath("YTDLP_COOKIES_FILE", process.env.YTDLP_COOKIES_FILE)
    : null,
  clientDist: path.join(projectRoot, "client/dist"),
} as const;

export const dirs = {
  tracks: path.join(config.dataDir, "tracks"),
  uploads: path.join(config.dataDir, "uploads"),
  tmp: path.join(config.dataDir, "tmp"),
} as const;


