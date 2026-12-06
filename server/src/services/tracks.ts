import { customAlphabet } from "nanoid";
import fs from "node:fs/promises";
import path from "node:path";
import type { Track, TrackSource } from "../../../shared/types.js";
import { config, dirs } from "../config.js";

const generateId = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 14);

export interface StoredTrack extends Track {
  filePath: string;
  sessionId: string;
}

const tracks = new Map<string, StoredTrack>();

function isExpired(track: StoredTrack): boolean {
  return track.expiresAt <= Date.now();
}

export function toPublicTrack(track: StoredTrack): Track {
  const { filePath: _filePath, sessionId: _sessionId, ...publicTrack } = track;
  return publicTrack;
}

export function listTracks(sessionId: string): Track[] {
  const now = Date.now();
  return [...tracks.values()]
    .filter((track) => track.sessionId === sessionId && track.expiresAt > now)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(toPublicTrack);
}

async function removeTrack(track: StoredTrack): Promise<void> {
  tracks.delete(track.id);
  await fs.rm(track.filePath, { force: true });
}

export function getStoredTrack(
  id: string,
  sessionId: string,
): StoredTrack | undefined {
  const track = tracks.get(id);
  if (!track || track.sessionId !== sessionId) return undefined;
  if (isExpired(track)) {
    void removeTrack(track);
    return undefined;
  }
  return track;
}

export function getAllStoredTracks(): StoredTrack[] {
  return [...tracks.values()];
}

export async function registerTrack(input: {
  sourcePath: string;
  title: string;
  artist: string | null;
  duration: number;
  thumbnail: string | null;
  sourceUrl: string | null;
  source: TrackSource;
  bitrate: number | null;
  peaks: number[];
  sessionId: string;
}): Promise<StoredTrack> {
  const id = generateId();
  const filePath = path.join(dirs.tracks, `${id}.mp3`);

  try {
    await fs.rename(input.sourcePath, filePath);
  } catch (error: any) {
    if (error?.code !== "EXDEV") throw error;
    await fs.copyFile(input.sourcePath, filePath);
    await fs.rm(input.sourcePath, { force: true });
  }

  const stat = await fs.stat(filePath);
  const now = Date.now();
  const track: StoredTrack = {
    id,
    title: input.title,
    artist: input.artist,
    duration: input.duration,
    thumbnail: input.thumbnail,
    sourceUrl: input.sourceUrl,
    source: input.source,
    bitrate: input.bitrate,
    sizeBytes: stat.size,
    peaks: input.peaks,
    createdAt: now,
    expiresAt: now + config.trackTtlMs,
    filePath,
    sessionId: input.sessionId,
  };

  tracks.set(id, track);
  return track;
}

export async function deleteTrack(
  id: string,
  sessionId: string,
): Promise<boolean> {
  const track = tracks.get(id);
  if (!track || track.sessionId !== sessionId) return false;
  await removeTrack(track);
  return true;
}

export async function sweepTracks(): Promise<void> {
  const now = Date.now();
  for (const track of [...tracks.values()]) {
    if (track.expiresAt <= now) {
      await removeTrack(track);
    }
  }
}
