import { Router } from "express";
import { HttpError } from "../lib/errors.js";
import { getJobForSession, toPublicJob } from "../services/jobs.js";
import { getSessionId } from "../services/sessions.js";

const router = Router();

router.get("/:id", (req, res) => {
  const job = getJobForSession(req.params.id, getSessionId(res));
  if (!job) {
    throw new HttpError(404, "Job tidak ditemukan atau sudah kedaluwarsa.");
  }
  res.json({ job: toPublicJob(job) });
});

export default router;
