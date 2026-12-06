import { customAlphabet } from "nanoid";
import type { Job, JobKind, TrimResult } from "../../../shared/types.js";
import { config } from "../config.js";

const generateId = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 16);

export interface StoredJob extends Job {
  sessionId: string;
}

const jobs = new Map<string, StoredJob>();
const jobTimers = new Map<string, NodeJS.Timeout>();

export function createJob(
  kind: JobKind,
  message: string,
  sessionId: string,
): StoredJob {
  const now = Date.now();
  const job: StoredJob = {
    id: generateId(),
    kind,
    status: "queued",
    progress: 0,
    message,
    createdAt: now,
    updatedAt: now,
    sessionId,
  };
  jobs.set(job.id, job);
  return job;
}

export function getJob(id: string): StoredJob | undefined {
  return jobs.get(id);
}

export function getJobForSession(
  id: string,
  sessionId: string,
): StoredJob | undefined {
  const job = jobs.get(id);
  return job?.sessionId === sessionId ? job : undefined;
}

export function toPublicJob(job: StoredJob): Job {
  const { sessionId: _sessionId, ...publicJob } = job;
  return publicJob;
}

export function updateJob(
  id: string,
  patch: Partial<Job>,
): StoredJob | undefined {
  const job = jobs.get(id);
  if (!job) return undefined;
  Object.assign(job, patch, { updatedAt: Date.now() });
  return job;
}

export function attachTrim(jobId: string, trim: TrimResult): void {
  updateJob(jobId, {
    status: "ready",
    progress: 100,
    message: "Potongan MP3 siap diunduh.",
    trim,
  });
}

export function forgetJobLater(jobId: string, delayMs = 60 * 60_000): void {
  const existing = jobTimers.get(jobId);
  if (existing) clearTimeout(existing);
  const timer = setTimeout(() => {
    jobs.delete(jobId);
    jobTimers.delete(jobId);
  }, delayMs);
  timer.unref();
  jobTimers.set(jobId, timer);
}

export function sweepJobs(): void {
  const now = Date.now();
  for (const job of [...jobs.values()]) {
    const finished =
      job.status === "ready" || job.status === "error";
    if (finished && now - job.updatedAt > 60 * 60_000) {
      jobs.delete(job.id);
      const timer = jobTimers.get(job.id);
      if (timer) clearTimeout(timer);
      jobTimers.delete(job.id);
    }
  }
}

let active = 0;
const queue: Array<() => Promise<void>> = [];

function pump(): void {
  while (active < config.maxConcurrentJobs && queue.length > 0) {
    const task = queue.shift();
    if (!task) break;
    active += 1;
    void task()
      .catch((error) => console.error("[job]", error))
      .finally(() => {
        active -= 1;
        pump();
      });
  }
}

export function enqueue(task: () => Promise<void>): void {
  queue.push(task);
  pump();
}
