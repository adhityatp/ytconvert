import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";

export interface AudioProbe {
  duration: number;
  bitrate: number | null;
  sizeBytes: number;
  codec: string | null;
  formatName: string | null;
}

const PROBE_ARGS = (file: string) => [
  "-v",
  "error",
  "-show_entries",
  "format=duration,bit_rate,size,format_name",
  "-show_entries",
  "stream=codec_name,codec_type",
  "-of",
  "json",
  file,
];

export async function probeAudio(file: string): Promise<AudioProbe> {
  const child = spawn(config.ffprobePath, PROBE_ARGS(file), {
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (chunk: Buffer) => (stdout += chunk.toString("utf8")));
  child.stderr.on("data", (chunk: Buffer) => (stderr += chunk.toString("utf8")));

  const code: number = await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (exitCode) => resolve(exitCode ?? -1));
  });

  if (code !== 0) {
    throw new Error(
      `Gagal membaca file audio (ffprobe): ${stderr.trim().slice(0, 500) || "file tidak valid"}`,
    );
  }

  let parsed: any;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    throw new Error("Output ffprobe tidak dapat dibaca.");
  }

  const audioStream = Array.isArray(parsed.streams)
    ? parsed.streams.find((stream: any) => stream.codec_type === "audio")
    : null;

  if (!audioStream) {
    throw new Error("File tidak memiliki track audio.");
  }

  const duration = Number(parsed.format?.duration);
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error("Durasi audio tidak valid.");
  }

  const bitrate = Number(parsed.format?.bit_rate);
  const sizeBytes = Number(parsed.format?.size);

  return {
    duration,
    bitrate: Number.isFinite(bitrate) && bitrate > 0 ? bitrate : null,
    sizeBytes: Number.isFinite(sizeBytes) && sizeBytes > 0 ? sizeBytes : 0,
    codec: audioStream.codec_name ?? null,
    formatName: parsed.format?.format_name ?? null,
  };
}

/**
 * Converts any supported input to MP3. If the input is already MP3, the file
 * is copied as-is so the original quality is preserved.
 */
export async function ensureMp3(
  input: string,
  output: string,
  onProgress?: (percent: number, message: string) => void,
): Promise<AudioProbe> {
  const probe = await probeAudio(input);

  if (probe.codec === "mp3") {
    onProgress?.(20, "Menyalin audio MP3...");
    if (path.resolve(input) !== path.resolve(output)) {
      await fs.copyFile(input, output);
    }
    return probe;
  }

  const totalDuration = probe.duration;
  onProgress?.(5, "Mengonversi audio ke MP3...");

  await runFfmpeg(
    [
      "-hide_banner",
      "-nostdin",
      "-v",
      "error",
      "-i",
      input,
      "-vn",
      "-map",
      "0:a:0",
      "-c:a",
      "libmp3lame",
      "-q:a",
      "2",
      "-progress",
      "pipe:1",
      "-nostats",
      "-y",
      output,
    ],
    (seconds) => {
      const percent = Math.min(95, Math.max(5, (seconds / totalDuration) * 90 + 5));
      onProgress?.(percent, "Mengonversi audio ke MP3...");
    },
  );

  return probeAudio(output);
}

function runFfmpeg(
  args: string[],
  onTime?: (seconds: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(config.ffmpegPath, args, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdoutBuffer = "";
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer) => {
      stdoutBuffer += chunk.toString("utf8");
      const lines = stdoutBuffer.split("\n");
      stdoutBuffer = lines.pop() ?? "";
      for (const line of lines) {
        const [key, value] = line.split("=");
        if (
          onTime &&
          (key === "out_time_us" || key === "out_time_ms") &&
          value
        ) {
          const seconds = Number(value) / 1_000_000;
          if (Number.isFinite(seconds)) onTime(seconds);
        }
      }
    });

    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 64 * 1024) stderr += chunk.toString("utf8");
    });

    child.once("error", reject);
    child.once("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(
            `FFmpeg gagal: ${stderr.trim().split("\n").slice(-3).join(" ").slice(0, 500) || `kode ${code}`}`,
          ),
        );
      }
    });
  });
}

/**
 * Computes a normalized waveform from the audio using FFmpeg to decode mono
 * PCM at a low sample rate. Returns `buckets` values between 0 and 1.
 */
export async function computePeaks(
  file: string,
  duration: number,
  buckets = 1200,
  sampleRate = 4000,
): Promise<number[]> {
  const safeBuckets = Math.max(100, Math.min(4000, Math.floor(buckets)));
  const totalSamples = Math.max(1, Math.round(duration * sampleRate));
  const samplesPerBucket = totalSamples / safeBuckets;
  const peaks = new Float32Array(safeBuckets);
  let sampleIndex = 0;
  let carry: Buffer = Buffer.alloc(0);

  await new Promise<void>((resolve, reject) => {
    const child = spawn(
      config.ffmpegPath,
      [
        "-hide_banner",
        "-nostdin",
        "-v",
        "error",
        "-i",
        file,
        "-ac",
        "1",
        "-ar",
        String(sampleRate),
        "-f",
        "s16le",
        "-",
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );

    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 32 * 1024) stderr += chunk.toString("utf8");
    });

    child.stdout.on("data", (chunk: Buffer) => {
      let buffer = carry.length ? Buffer.concat([carry, chunk]) : chunk;
      const usable = buffer.length - (buffer.length % 2);
      carry = buffer.subarray(usable);

      for (let offset = 0; offset < usable; offset += 2) {
        const value = buffer.readInt16LE(offset) / 32768;
        const bucket = Math.min(
          safeBuckets - 1,
          Math.floor(sampleIndex / samplesPerBucket),
        );
        const amplitude = Math.abs(value);
        if (amplitude > peaks[bucket]) peaks[bucket] = amplitude;
        sampleIndex += 1;
      }
    });

    child.once("error", reject);
    child.once("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(
            `Gagal membuat waveform: ${stderr.trim().slice(0, 500) || `kode ${code}`}`,
          ),
        );
      }
    });
  });

  let max = 0;
  for (let index = 0; index < peaks.length; index += 1) {
    if (peaks[index] > max) max = peaks[index];
  }

  const result: number[] = new Array(safeBuckets);
  for (let index = 0; index < peaks.length; index += 1) {
    const normalized = max > 0 ? peaks[index] / max : 0;
    result[index] = Math.round(normalized * 1000) / 1000;
  }

  return result;
}

/**
 * Trims an MP3 without re-encoding when possible so the original quality is
 * preserved. Falls back to libmp3lame if stream copy is not supported.
 */
export async function trimAudio(
  input: string,
  output: string,
  start: number,
  end: number,
  onProgress?: (percent: number) => void,
): Promise<void> {
  const duration = Math.max(0.1, end - start);
  const probe = await probeAudio(input);
  const copy = probe.codec === "mp3";

  const inputArgs = [
    "-hide_banner",
    "-nostdin",
    "-v",
    "error",
    "-ss",
    start.toFixed(3),
    "-t",
    duration.toFixed(3),
    "-i",
    input,
    "-map",
    "0:a:0",
  ];

  const outputArgs = [
    "-avoid_negative_ts",
    "make_zero",
    "-id3v2_version",
    "3",
    "-progress",
    "pipe:1",
    "-nostats",
    "-y",
    output,
  ];

  const onTime = (seconds: number) => {
    onProgress?.(Math.min(99, (seconds / duration) * 100));
  };

  try {
    await runFfmpeg([...inputArgs, "-c:a", "copy", ...outputArgs], onTime);
  } catch (error) {
    if (!copy) throw error;
    await fs.rm(output, { force: true });
    await runFfmpeg(
      [...inputArgs, "-c:a", "libmp3lame", "-q:a", "2", ...outputArgs],
      onTime,
    );
  }

  onProgress?.(100);
}


