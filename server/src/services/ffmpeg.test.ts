import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { run } from "./exec.js";
import { computePeaks, probeAudio, trimAudio } from "./ffmpeg.js";

const workDir = path.join(os.tmpdir(), `ytconvert-test-${process.pid}`);
const source = path.join(workDir, "source.mp3");
const trimmed = path.join(workDir, "trimmed.mp3");

beforeAll(async () => {
  await fs.mkdir(workDir, { recursive: true });
  const result = await run("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=440:duration=12",
    "-c:a",
    "libmp3lame",
    "-b:a",
    "128k",
    "-y",
    source,
  ]);
  if (result.code !== 0) {
    throw new Error(`Could not create fixture: ${result.stderr}`);
  }
}, 30_000);

afterAll(async () => {
  await fs.rm(workDir, { recursive: true, force: true });
});

describe("ffmpeg services", () => {
  it("probes the generated MP3", async () => {
    const probe = await probeAudio(source);
    expect(probe.codec).toBe("mp3");
    expect(probe.duration).toBeGreaterThan(11.5);
    expect(probe.duration).toBeLessThan(12.5);
  });

  it("computes normalized waveform peaks", async () => {
    const peaks = await computePeaks(source, 12, 400);
    expect(peaks).toHaveLength(400);
    expect(Math.max(...peaks)).toBeCloseTo(1, 3);
    expect(peaks.some((peak) => peak > 0.5)).toBe(true);
    expect(peaks.every((peak) => peak >= 0 && peak <= 1)).toBe(true);
  }, 30_000);

  it("trims the MP3 with accurate duration", async () => {
    const progress: number[] = [];
    await trimAudio(source, trimmed, 2, 5.5, (percent) =>
      progress.push(percent),
    );
    const probe = await probeAudio(trimmed);
    expect(probe.codec).toBe("mp3");
    expect(probe.duration).toBeGreaterThan(3.4);
    expect(probe.duration).toBeLessThan(3.7);
    expect(progress.at(-1)).toBe(100);
  }, 30_000);
});
