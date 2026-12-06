import express, { type NextFunction, type Request, type Response } from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import multer from "multer";
import { config } from "./config.js";
import { HttpError } from "./lib/errors.js";
import healthRouter from "./routes/health.js";
import jobsRouter from "./routes/jobs.js";
import sessionRouter from "./routes/session.js";
import tracksRouter from "./routes/tracks.js";
import trimsRouter from "./routes/trims.js";
import { sessionMiddleware } from "./services/sessions.js";

export function createApp(): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", true);

  app.use(sessionMiddleware);
  app.use(express.json({ limit: "1mb" }));

  app.use("/api/session", sessionRouter);
  app.use("/api/health", healthRouter);
  app.use("/api/jobs", jobsRouter);
  app.use("/api/tracks", tracksRouter);
  app.use("/api/trims", trimsRouter);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Endpoint API tidak ditemukan." });
  });

  if (existsSync(config.clientDist)) {
    app.use(
      express.static(config.clientDist, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          } else {
            res.setHeader("Cache-Control", "no-cache");
          }
        },
      }),
    );

    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api/")) {
        next();
        return;
      }
      res.sendFile(path.join(config.clientDist, "index.html"));
    });
  }

  app.use((req, res) => {
    res.status(404).json({ error: "Halaman tidak ditemukan." });
  });

  app.use(
    (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (res.headersSent) return;

      if (error instanceof HttpError) {
        res.status(error.status).json({ error: error.message });
        return;
      }

      if (error instanceof multer.MulterError) {
        const message =
          error.code === "LIMIT_FILE_SIZE"
            ? `Ukuran file melebihi batas ${Math.round(config.maxUploadBytes / (1024 * 1024))} MB.`
            : `Upload gagal: ${error.message}`;
        res.status(400).json({ error: message });
        return;
      }

      const message =
        error instanceof Error ? error.message : "Terjadi kesalahan pada server.";
      console.error("[server]", error);
      res.status(500).json({ error: message });
    },
  );

  return app;
}
