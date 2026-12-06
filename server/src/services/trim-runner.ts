import fs from "node:fs/promises";
import path from "node:path";
import { dirs } from "../config.js";
import { errorMessage } from "../lib/errors.js";
import { sanitizeFileName } from "../lib/format.js";
import { trimAudio } from "./ffmpeg.js";
import { attachTrim, forgetJobLater, updateJob } from "./jobs.js";
import type { StoredTrack } from "./tracks.js";
import { addTrim } from "./trims.js";

function timeToken(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}m${String(s).padStart(2, "0")}s`;
}

export async function runTrim(
  jobId: string,
  track: StoredTrack,
  start: number,
  end: number,
  sessionId: string,
): Promise<void> {
  const outputPath = path.join(dirs.tmp, `trim-${jobId}.mp3`);

  try {
    updateJob(jobId, {
      status: "processing",
      progress: 1,
      message: "Memotong audio dengan FFmpeg...",
    });

    await trimAudio(track.filePath, outputPath, start, end, (percent) => {
      updateJob(jobId, {
        status: "processing",
        progress: Math.max(1, Math.round(percent)),
        message: `Memotong audio... ${Math.round(percent)}%`,
      });
    });

    updateJob(jobId, {
      status: "processing",
      progress: 97,
      message: "Menyiapkan file unduhan...",
    });

    const stat = await fs.stat(outputPath);
    const fileName = `${sanitizeFileName(track.title)} [${timeToken(start)}-${timeToken(end)}].mp3`;

    const trim = addTrim({
      trackId: track.id,
      filePath: outputPath,
      fileName,
      start,
      end,
      sizeBytes: stat.size,
      sessionId,
    });

    attachTrim(jobId, {
      id: trim.id,
      trackId: trim.trackId,
      start: trim.start,
      end: trim.end,
      duration: trim.duration,
      fileName: trim.fileName,
      sizeBytes: trim.sizeBytes,
      downloadUrl: trim.downloadUrl,
      expiresAt: trim.expiresAt,
    });
    forgetJobLater(jobId);
  } catch (error) {
    await fs.rm(outputPath, { force: true });
    updateJob(jobId, {
      status: "error",
      progress: 0,
      message: "Gagal memotong audio.",
      error: errorMessage(error),
    });
    forgetJobLater(jobId, 2 * 60 * 60_000);
  }
}
