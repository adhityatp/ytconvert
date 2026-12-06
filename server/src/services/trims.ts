import { customAlphabet } from "nanoid";
import fs from "node:fs/promises";
import type { TrimResult } from "../../../shared/types.js";
import { config } from "../config.js";

const generateId = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 18);

export interface StoredTrim extends TrimResult {
  filePath: string;
  sessionId: string;
}

const trims = new Map<string, StoredTrim>();

export function addTrim(input: {
  trackId: string;
  filePath: string;
  fileName: string;
  start: number;
  end: number;
  sizeBytes: number;
  sessionId: string;
}): StoredTrim {
  const id = generateId();
  const now = Date.now();
  const trim: StoredTrim = {
    id,
    trackId: input.trackId,
    start: input.start,
    end: input.end,
    duration: input.end - input.start,
    fileName: input.fileName,
    sizeBytes: input.sizeBytes,
    downloadUrl: `/api/trims/${id}/file`,
    expiresAt: now + config.trimTtlMs,
    filePath: input.filePath,
    sessionId: input.sessionId,
  };
  trims.set(id, trim);
  return trim;
}

export function toPublicTrim(trim: StoredTrim): TrimResult {
  const { filePath: _filePath, sessionId: _sessionId, ...publicTrim } = trim;
  return publicTrim;
}

export function getTrim(
  id: string,
  sessionId: string,
): StoredTrim | undefined {
  const trim = trims.get(id);
  if (!trim || trim.sessionId !== sessionId) return undefined;
  if (trim.expiresAt <= Date.now()) {
    void removeTrim(id);
    return undefined;
  }
  return trim;
}

export async function removeTrim(id: string): Promise<void> {
  const trim = trims.get(id);
  if (!trim) return;
  trims.delete(id);
  await fs.rm(trim.filePath, { force: true });
}

export async function sweepTrims(): Promise<void> {
  const now = Date.now();
  for (const trim of [...trims.values()]) {
    if (trim.expiresAt <= now) {
      trims.delete(trim.id);
      await fs.rm(trim.filePath, { force: true });
    }
  }
}
