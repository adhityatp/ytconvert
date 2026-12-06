import { randomBytes } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export const SESSION_COOKIE = "ytconvert_sid";

const SESSION_TTL_MS = 12 * 60 * 60_000;

interface SessionRecord {
  ip: string;
  createdAt: number;
  lastSeenAt: number;
}

const sessions = new Map<string, SessionRecord>();

function normalizeIp(value: string | undefined | null): string {
  if (!value) return "unknown";
  return value.startsWith("::ffff:") ? value.slice(7) : value;
}

function requestIp(req: Request): string {
  return normalizeIp(req.ip || req.socket.remoteAddress);
}

function parseCookies(header: string | undefined): Record<string, string> {
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    const key = part.slice(0, separator).trim();
    if (!key) continue;
    const raw = part.slice(separator + 1).trim();
    try {
      result[key] = decodeURIComponent(raw);
    } catch {
      result[key] = raw;
    }
  }
  return result;
}

function createSession(req: Request, res: Response): string {
  const id = randomBytes(32).toString("base64url");
  const now = Date.now();
  sessions.set(id, {
    ip: requestIp(req),
    createdAt: now,
    lastSeenAt: now,
  });
  res.cookie(SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.secure,
    path: "/",
  });
  return id;
}

/**
 * Each browser gets an opaque session cookie. If the same cookie is used from
 * another IP, a fresh session is created instead of sharing the old one.
 */
export function sessionMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const existingId = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  const ip = requestIp(req);
  const existing = existingId ? sessions.get(existingId) : undefined;

  if (existing && existing.ip === ip) {
    existing.lastSeenAt = Date.now();
    res.locals.sessionId = existingId;
  } else {
    res.locals.sessionId = createSession(req, res);
  }

  next();
}

export function getSessionId(res: Response): string {
  const sessionId = res.locals.sessionId;
  if (typeof sessionId !== "string" || sessionId.length === 0) {
    throw new Error("Session belum diinisialisasi.");
  }
  return sessionId;
}

export function sweepSessions(): void {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (now - session.lastSeenAt > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
}
