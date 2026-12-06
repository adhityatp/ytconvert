import { Router } from "express";
import multer from "multer";
import path from "node:path";
import { customAlphabet } from "nanoid";
import { config, dirs } from "../config.js";
import { HttpError } from "../lib/errors.js";
import { formatTimePrecise, sanitizeFileName } from "../lib/format.js";
import {
  normalizeYouTubeUrl,
  trimRequestSchema,
  validateTrimRange,
  youtubeRequestSchema,
} from "../lib/validation.js";
import { enqueue, createJob, toPublicJob } from "../services/jobs.js";
import { getSessionId } from "../services/sessions.js";
import { runTrim } from "../services/trim-runner.js";
import { runUploadIngest, runYouTubeIngest } from "../services/ingest.js";
import {
  deleteTrack,
  getStoredTrack,
  listTracks,
  toPublicTrack,
} from "../services/tracks.js";

const generateUploadName = customAlphabet(
  "0123456789abcdefghijklmnopqrstuvwxyz",
  18,
);

const AUDIO_EXTENSIONS = new Set([
  ".mp3",
  ".wav",
  ".m4a",
  ".mp4",
  ".aac",
  ".ogg",
  ".oga",
  ".opus",
  ".flac",
  ".webm",
  ".mpeg",
  ".mpga",
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, dirs.uploads),
    filename: (_req, file, callback) => {
      const ext = path.extname(file.originalname).toLowerCase();
      callback(null, `${generateUploadName()}${AUDIO_EXTENSIONS.has(ext) ? ext : ".bin"}`);
    },
  }),
  limits: {
    fileSize: config.maxUploadBytes,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = (file.mimetype || "").toLowerCase();
    const looksLikeAudio =
      AUDIO_EXTENSIONS.has(ext) ||
      mime.startsWith("audio/") ||
      mime === "video/mp4" ||
      mime === "video/webm" ||
      mime === "application/octet-stream";

    if (!looksLikeAudio) {
      callback(
        new HttpError(
          400,
          "Format file tidak didukung. Gunakan MP3, WAV, M4A, AAC, OGG, OPUS, FLAC, atau WEBM.",
        ),
      );
      return;
    }
    callback(null, true);
  },
});

const router = Router();

router.get("/", (_req, res) => {
  res.json({ tracks: listTracks(getSessionId(res)) });
});

router.post("/youtube", (req, res) => {
  const parsed = youtubeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message || "URL tidak valid.");
  }

  const url = normalizeYouTubeUrl(parsed.data.url);
  if (!url) {
    throw new HttpError(
      400,
      "URL YouTube tidak valid. Contoh: https://www.youtube.com/watch?v=...",
    );
  }

  const sessionId = getSessionId(res);
  const job = createJob("ingest", "Menambahkan ke antrean...", sessionId);
  enqueue(() => runYouTubeIngest(job.id, url, sessionId));

  res.status(202).json({ job: toPublicJob(job) });
});

router.post("/upload", upload.single("file"), (req, res) => {
  const file = req.file;
  if (!file) {
    throw new HttpError(400, "File audio wajib dipilih.");
  }

  const sessionId = getSessionId(res);
  const job = createJob("ingest", "Menambahkan file ke antrean...", sessionId);
  enqueue(() =>
    runUploadIngest(job.id, file.path, file.originalname, sessionId),
  );

  res.status(202).json({ job: toPublicJob(job) });
});

router.get("/:id", (req, res) => {
  const track = getStoredTrack(req.params.id, getSessionId(res));
  if (!track) {
    throw new HttpError(404, "Track tidak ditemukan atau sudah kedaluwarsa.");
  }
  res.json({ track: toPublicTrack(track) });
});

router.get("/:id/audio", (req, res, next) => {
  const track = getStoredTrack(req.params.id, getSessionId(res));
  if (!track) {
    throw new HttpError(404, "Track tidak ditemukan atau sudah kedaluwarsa.");
  }

  res.sendFile(
    track.filePath,
    {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    },
    (error) => {
      if (error && !res.headersSent) next(error);
    },
  );
});

router.get("/:id/download", (req, res, next) => {
  const track = getStoredTrack(req.params.id, getSessionId(res));
  if (!track) {
    throw new HttpError(404, "Track tidak ditemukan atau sudah kedaluwarsa.");
  }

  res.download(
    track.filePath,
    `${sanitizeFileName(track.title)}.mp3`,
    (error) => {
      if (error && !res.headersSent) next(error);
    },
  );
});

router.delete("/:id", async (req, res) => {
  const deleted = await deleteTrack(req.params.id, getSessionId(res));
  if (!deleted) {
    throw new HttpError(404, "Track tidak ditemukan.");
  }
  res.status(204).end();
});

router.post("/:id/trims", (req, res) => {
  const track = getStoredTrack(req.params.id, getSessionId(res));
  if (!track) {
    throw new HttpError(404, "Track tidak ditemukan atau sudah kedaluwarsa.");
  }

  const parsed = trimRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message || "Rentang tidak valid.");
  }

  let range: { start: number; end: number };
  try {
    range = validateTrimRange(parsed.data.start, parsed.data.end, track.duration);
  } catch (error) {
    throw new HttpError(400, error instanceof Error ? error.message : "Rentang tidak valid.");
  }

  const sessionId = getSessionId(res);
  const job = createJob(
    "trim",
    `Memotong ${formatTimePrecise(range.start)} - ${formatTimePrecise(range.end)}...`,
    sessionId,
  );
  enqueue(() =>
    runTrim(job.id, track, range.start, range.end, sessionId),
  );

  res.status(202).json({ job: toPublicJob(job) });
});

export default router;
