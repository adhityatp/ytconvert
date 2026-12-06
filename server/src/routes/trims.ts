import { Router } from "express";
import fs from "node:fs";
import { HttpError } from "../lib/errors.js";
import { getSessionId } from "../services/sessions.js";
import { getTrim, removeTrim, toPublicTrim } from "../services/trims.js";

const router = Router();

function contentDisposition(fileName: string): string {
  const ascii = fileName
    .replace(/[^\x20-\x7e]/g, "_")
    .replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(fileName).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

router.get("/:id", (req, res) => {
  const trim = getTrim(req.params.id, getSessionId(res));
  if (!trim) {
    throw new HttpError(404, "Hasil potongan tidak ditemukan atau sudah kedaluwarsa.");
  }
  res.json({ trim: toPublicTrim(trim) });
});

router.get("/:id/file", (req, res, next) => {
  const trim = getTrim(req.params.id, getSessionId(res));
  if (!trim) {
    throw new HttpError(404, "Hasil potongan tidak ditemukan atau sudah kedaluwarsa.");
  }

  let stat: fs.Stats;
  try {
    stat = fs.statSync(trim.filePath);
  } catch {
    void removeTrim(trim.id);
    throw new HttpError(404, "File potongan sudah tidak tersedia.");
  }

  res.setHeader("Content-Type", "audio/mpeg");
  res.setHeader("Content-Length", String(stat.size));
  res.setHeader("Content-Disposition", contentDisposition(trim.fileName));
  res.setHeader("Cache-Control", "no-store");

  const stream = fs.createReadStream(trim.filePath);
  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    void removeTrim(trim.id);
  };

  stream.on("error", (error) => {
    cleanup();
    if (!res.headersSent) next(error);
    else res.destroy(error);
  });

  res.on("finish", cleanup);
  res.on("close", cleanup);

  stream.pipe(res);
});

export default router;
