import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { getVersion } from "./exec.js";

export interface YouTubeInfo {
  title: string;
  uploader: string | null;
  thumbnail: string | null;
  webpageUrl: string | null;
}

export interface YouTubeDownloadResult {
  filePath: string;
  info: YouTubeInfo;
}

export function resolveYtdlpBinary(): string {
  if (existsSync(config.ytdlpPath)) return config.ytdlpPath;
  return "yt-dlp";
}

export function getYtdlpVersion(): Promise<string | null> {
  return getVersion(resolveYtdlpBinary(), ["--version"]);
}

function friendlyError(stderr: string): string {
  const text = stderr.trim();
  const lower = text.toLowerCase();

  if (lower.includes("sign in to confirm") || lower.includes("bot")) {
    return "YouTube meminta verifikasi (anti-bot). Coba lagi nanti, perbarui yt-dlp, atau gunakan file cookies melalui YTDLP_COOKIES_FILE. Alternatif: upload file audio secara manual.";
  }
  if (lower.includes("private video")) {
    return "Video ini privat dan tidak dapat diunduh.";
  }
  if (lower.includes("video unavailable")) {
    return "Video tidak tersedia atau telah dihapus.";
  }
  if (lower.includes("age") && lower.includes("restricted")) {
    return "Video dibatasi usia. Gunakan cookies atau upload file audio secara manual.";
  }
  if (lower.includes("is not a valid url")) {
    return "URL YouTube tidak valid.";
  }

  const lastLines = text.split("\n").filter(Boolean).slice(-3).join(" ");
  return lastLines
    ? `Gagal mengunduh audio: ${lastLines.slice(0, 600)}`
    : "Gagal mengunduh audio dari YouTube.";
}

export async function downloadYouTubeAudio(options: {
  url: string;
  workDir: string;
  onProgress: (percent: number, message: string) => void;
  timeoutMs?: number;
}): Promise<YouTubeDownloadResult> {
  const { url, workDir, onProgress, timeoutMs = 30 * 60_000 } = options;
  await fs.mkdir(workDir, { recursive: true });

  const binary = resolveYtdlpBinary();
  const args = [
    "--no-playlist",
    "--no-warnings",
    "--newline",
    "--no-simulate",
    "--extract-audio",
    "--audio-format",
    "mp3",
    "--audio-quality",
    "0",
    "--write-info-json",
    "--socket-timeout",
    "20",
    "--retries",
    "3",
    "--fragment-retries",
    "3",
    "--js-runtimes",
    "node",
    "--output",
    path.join(workDir, "%(id)s.%(ext)s"),
  ];

  if (config.cookiesFile) {
    args.push("--cookies", config.cookiesFile);
  }

  if (config.ffmpegPath !== "ffmpeg" && existsSync(config.ffmpegPath)) {
    args.push("--ffmpeg-location", path.dirname(config.ffmpegPath));
  }

  args.push(url);

  onProgress(0, "Mengambil informasi video...");

  return new Promise<YouTubeDownloadResult>((resolve, reject) => {
    const child = spawn(binary, args, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdoutBuffer = "";
    let stderr = "";
    let lastPercent = 0;
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    const handleLine = (line: string) => {
      const clean = line.trim();
      if (!clean) return;

      const progressMatch = clean.match(/\[download\]\s+([\d.]+)%/);
      if (progressMatch) {
        const percent = Math.min(90, Number(progressMatch[1]) * 0.9);
        if (percent >= lastPercent) {
          lastPercent = percent;
          onProgress(percent, `Mengunduh audio... ${Math.floor(Number(progressMatch[1]))}%`);
        }
        return;
      }

      if (clean.includes("[ExtractAudio]")) {
        onProgress(91, "Mengonversi audio ke MP3...");
        return;
      }

      if (clean.includes("[Metadata]") || clean.includes("[info]")) {
        onProgress(93, "Menyiapkan metadata...");
      }
    };

    child.stdout.on("data", (chunk: Buffer) => {
      stdoutBuffer += chunk.toString("utf8");
      const lines = stdoutBuffer.split("\n");
      stdoutBuffer = lines.pop() ?? "";
      lines.forEach(handleLine);
    });

    child.stderr.on("data", (chunk: Buffer) => {
      const text = chunk.toString("utf8");
      if (stderr.length < 64 * 1024) stderr += text;
      text.split("\n").forEach(handleLine);
    });

    child.once("error", (error) => {
      clearTimeout(timer);
      reject(
        new Error(
          `Tidak dapat menjalankan yt-dlp (${binary}). Pastikan sudah terpasang: ${error.message}`,
        ),
      );
    });

    child.once("close", async (code) => {
      clearTimeout(timer);

      if (timedOut) {
        reject(new Error("Unduhan melewati batas waktu 30 menit."));
        return;
      }

      if (code !== 0) {
        reject(new Error(friendlyError(stderr)));
        return;
      }

      try {
        const files = await fs.readdir(workDir);
        const mp3Name = files.find((name) => name.toLowerCase().endsWith(".mp3"));
        const infoName = files.find((name) => name.endsWith(".info.json"));

        if (!mp3Name) {
          reject(new Error("yt-dlp selesai tetapi file MP3 tidak ditemukan."));
          return;
        }

        let info: YouTubeInfo = {
          title: mp3Name.replace(/\.mp3$/i, ""),
          uploader: null,
          thumbnail: null,
          webpageUrl: url,
        };

        if (infoName) {
          try {
            const raw = await fs.readFile(path.join(workDir, infoName), "utf8");
            const parsed = JSON.parse(raw);
            info = {
              title:
                typeof parsed.title === "string" && parsed.title.trim()
                  ? parsed.title.trim()
                  : info.title,
              uploader:
                typeof parsed.uploader === "string" ? parsed.uploader : null,
              thumbnail:
                typeof parsed.thumbnail === "string" ? parsed.thumbnail : null,
              webpageUrl:
                typeof parsed.webpage_url === "string"
                  ? parsed.webpage_url
                  : url,
            };
          } catch {
            // Metadata is optional; keep fallbacks.
          }
        }

        resolve({
          filePath: path.join(workDir, mp3Name),
          info,
        });
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  });
}
