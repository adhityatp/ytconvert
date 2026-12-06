import { z } from "zod";

const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

export function normalizeYouTubeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const host = url.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) return null;

  if (host === "youtu.be" || host === "www.youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    if (!id || !/^[\w-]{6,20}$/.test(id)) return null;
  } else {
    const videoId = url.searchParams.get("v");
    const isShorts = url.pathname.startsWith("/shorts/");
    const isEmbed = url.pathname.startsWith("/embed/");
    if (!videoId && !isShorts && !isEmbed && !url.pathname.startsWith("/live/")) {
      return null;
    }
  }

  return url.toString();
}

export const youtubeRequestSchema = z.object({
  url: z.string().trim().min(1, "URL wajib diisi."),
});

export const trimRequestSchema = z
  .object({
    start: z.number().finite("Waktu mulai tidak valid."),
    end: z.number().finite("Waktu selesai tidak valid."),
  })
  .refine((value) => value.start >= 0, {
    message: "Waktu mulai tidak boleh negatif.",
    path: ["start"],
  })
  .refine((value) => value.end > value.start, {
    message: "Waktu selesai harus lebih besar dari waktu mulai.",
    path: ["end"],
  });

export function validateTrimRange(
  start: number,
  end: number,
  duration: number,
): { start: number; end: number } {
  // Browsers may report an MP3 duration a fraction of a second longer than
  // ffprobe (frame padding), so allow a small tolerance and clamp.
  const tolerance = 0.5;

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    throw new Error("Rentang waktu tidak valid.");
  }
  if (start < 0) {
    throw new Error("Waktu mulai tidak boleh negatif.");
  }
  if (end > duration + tolerance) {
    throw new Error("Waktu selesai melebihi durasi audio.");
  }
  if (end - start < 0.5) {
    throw new Error("Potongan minimal 0,5 detik.");
  }

  return {
    start: Math.max(0, Math.min(start, duration)),
    end: Math.max(0, Math.min(end, duration)),
  };
}
