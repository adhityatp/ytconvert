import { Router } from "express";
import { HttpError } from "../lib/errors.js";
import { getJob } from "../services/jobs.js";

const router = Router();

router.get("/:id", (req, res) => {
  const job = getJob(req.params.id);
  if (!job) {
    throw new HttpError(404, "Job tidak ditemukan atau sudah kedaluwarsa.");
  }
  res.json({ job });
});

export default router;
