import fs from "node:fs/promises";
import path from "node:path";
import { dirs } from "../config.js";
import { sweepJobs } from "./jobs.js";
import { sweepSessions } from "./sessions.js";
import { sweepTracks, getAllStoredTracks } from "./tracks.js";
import { sweepTrims } from "./trims.js";

export async function initStorage(): Promise<void> {
  await fs.mkdir(dirs.tracks, { recursive: true });
  await fs.mkdir(dirs.uploads, { recursive: true });
  await fs.mkdir(dirs.tmp, { recursive: true });

  // Leftover temporary files are always safe to remove.
  await fs.rm(dirs.tmp, { recursive: true, force: true });
  await fs.rm(dirs.uploads, { recursive: true, force: true });
  await fs.mkdir(dirs.tmp, { recursive: true });
  await fs.mkdir(dirs.uploads, { recursive: true });

  // Tracks from a previous process cannot be restored (metadata lives in
  // memory), so remove stale files that are clearly orphaned.
  await sweepOrphanTrackFiles();
}

async function sweepOrphanTrackFiles(): Promise<void> {
  const keep = new Set(
    getAllStoredTracks().map((track) => path.basename(track.filePath)),
  );
  let entries: string[] = [];
  try {
    entries = await fs.readdir(dirs.tracks);
  } catch {
    return;
  }

  const now = Date.now();
  for (const entry of entries) {
    if (keep.has(entry)) continue;
    const filePath = path.join(dirs.tracks, entry);
    try {
      const stat = await fs.stat(filePath);
      if (now - stat.mtimeMs > 10 * 60_000) {
        await fs.rm(filePath, { force: true });
      }
    } catch {
      // File may already be gone.
    }
  }
}

async function sweepStaleDirectory(
  directory: string,
  maxAgeMs: number,
): Promise<void> {
  let entries: string[] = [];
  try {
    entries = await fs.readdir(directory);
  } catch {
    return;
  }
  const now = Date.now();
  for (const entry of entries) {
    const filePath = path.join(directory, entry);
    try {
      const stat = await fs.stat(filePath);
      if (now - stat.mtimeMs > maxAgeMs) {
        await fs.rm(filePath, { recursive: true, force: true });
      }
    } catch {
      // Already removed.
    }
  }
}

export async function sweepAll(): Promise<void> {
  sweepSessions();
  await Promise.allSettled([
    sweepTracks(),
    sweepTrims(),
    sweepOrphanTrackFiles(),
    sweepStaleDirectory(dirs.uploads, 2 * 60 * 60_000),
    sweepStaleDirectory(dirs.tmp, 2 * 60 * 60_000),
  ]);
  sweepJobs();
}

export function startCleanupLoop(): NodeJS.Timeout {
  const interval = setInterval(() => {
    void sweepAll();
  }, 5 * 60_000);
  interval.unref();
  return interval;
}
