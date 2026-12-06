import fs from "node:fs/promises";
import path from "node:path";
import { config, dirs } from "../config.js";
import { errorMessage } from "../lib/errors.js";
import { sanitizeFileName } from "../lib/format.js";
import { computePeaks, ensureMp3, probeAudio } from "./ffmpeg.js";
import { forgetJobLater, updateJob } from "./jobs.js";
import { registerTrack } from "./tracks.js";
import { downloadYouTubeAudio } from "./ytdlp.js";

function assertDuration(duration: number): void {
  if (duration < 0.5) {
    throw new Error("Audio terlalu pendek (minimal 0,5 detik).");
  }
  if (duration > config.maxTrackSeconds) {
    const maxMinutes = Math.round(config.maxTrackSeconds / 60);
    throw new Error(
      `Durasi audio melebihi batas ${maxMinutes} menit. Gunakan file yang lebih pendek.`,
    );
  }
}

export async function runYouTubeIngest(
  jobId: string,
  url: string,
  sessionId: string,
): Promise<void> {
  const workDir = path.join(dirs.tmp, `ingest-${jobId}`);

  try {
    updateJob(jobId, {
      status: "downloading",
      progress: 1,
      message: "Mengambil informasi video...",
    });

    const { filePath, info } = await downloadYouTubeAudio({
      url,
      workDir,
      onProgress: (percent, message) => {
        updateJob(jobId, {
          status: percent >= 91 ? "processing" : "downloading",
          progress: Math.round(percent),
          message,
        });
      },
    });

    updateJob(jobId, {
      status: "processing",
      progress: 94,
      message: "Membaca metadata audio...",
    });

    const probe = await probeAudio(filePath);
    assertDuration(probe.duration);

    updateJob(jobId, {
      status: "processing",
      progress: 96,
      message: "Membuat waveform...",
    });

    const peaks = await computePeaks(filePath, probe.duration);

    const track = await registerTrack({
      sourcePath: filePath,
      title: info.title || "Tanpa Judul",
      artist: info.uploader,
      duration: probe.duration,
      thumbnail: info.thumbnail,
      sourceUrl: info.webpageUrl,
      source: "youtube",
      bitrate: probe.bitrate,
      peaks,
      sessionId,
    });

    updateJob(jobId, {
      status: "ready",
      progress: 100,
      message: "Audio siap dipotong dan diunduh.",
      trackId: track.id,
    });
    forgetJobLater(jobId);
  } catch (error) {
    const message = errorMessage(error);
    updateJob(jobId, {
      status: "error",
      progress: 0,
      message: "Gagal memproses audio.",
      error: message,
    });
    forgetJobLater(jobId, 2 * 60 * 60_000);
  } finally {
    await fs.rm(workDir, { recursive: true, force: true });
  }
}

export async function runUploadIngest(
  jobId: string,
  uploadPath: string,
  originalName: string,
  sessionId: string,
): Promise<void> {
  const outputPath = path.join(dirs.tmp, `upload-${jobId}.mp3`);

  try {
    updateJob(jobId, {
      status: "processing",
      progress: 5,
      message: "Memeriksa file audio...",
    });

    const probe = await ensureMp3(uploadPath, outputPath, (percent, message) => {
      updateJob(jobId, {
        status: "processing",
        progress: Math.round(percent),
        message,
      });
    });
    assertDuration(probe.duration);

    updateJob(jobId, {
      status: "processing",
      progress: 90,
      message: "Membuat waveform...",
    });

    const peaks = await computePeaks(outputPath, probe.duration);

    const title =
      sanitizeFileName(originalName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ")) ||
      "Audio Unggahan";

    const track = await registerTrack({
      sourcePath: outputPath,
      title,
      artist: null,
      duration: probe.duration,
      thumbnail: null,
      sourceUrl: null,
      source: "upload",
      bitrate: probe.bitrate,
      peaks,
      sessionId,
    });

    updateJob(jobId, {
      status: "ready",
      progress: 100,
      message: "Audio siap dipotong dan diunduh.",
      trackId: track.id,
    });
    forgetJobLater(jobId);
  } catch (error) {
    const message = errorMessage(error);
    updateJob(jobId, {
      status: "error",
      progress: 0,
      message: "Gagal memproses file audio.",
      error: message,
    });
    forgetJobLater(jobId, 2 * 60 * 60_000);
  } finally {
    await fs.rm(uploadPath, { force: true });
    await fs.rm(outputPath, { force: true });
  }
}
