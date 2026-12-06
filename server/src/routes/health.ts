import { Router } from "express";
import { config } from "../config.js";
import type { HealthInfo } from "../../../shared/types.js";
import { getVersion, run } from "../services/exec.js";
import { getYtdlpVersion } from "../services/ytdlp.js";

const router = Router();

async function ffmpegVersion(): Promise<{ available: boolean; version: string | null }> {
  const version = await getVersion(config.ffmpegPath, ["-version"]);
  return { available: version !== null, version };
}

async function ffprobeVersion(): Promise<{ available: boolean; version: string | null }> {
  const version = await getVersion(config.ffprobePath, ["-version"]);
  return { available: version !== null, version };
}

router.get("/", async (_req, res) => {
  const [ffmpeg, ffprobe, ytdlp] = await Promise.all([
    ffmpegVersion(),
    ffprobeVersion(),
    getYtdlpVersion().then((version) => ({
      available: version !== null,
      version,
    })),
  ]);

  const info: HealthInfo = {
    ok: ffmpeg.available && ffprobe.available && ytdlp.available,
    ffmpeg,
    ffprobe,
    ytdlp,
    uptime: process.uptime(),
  };

  res.json(info);
});

export default router;
