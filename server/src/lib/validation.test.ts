import { describe, expect, it } from "vitest";
import {
  normalizeYouTubeUrl,
  validateTrimRange,
  trimRequestSchema,
} from "./validation.js";

describe("normalizeYouTubeUrl", () => {
  it("accepts common YouTube URL forms", () => {
    expect(
      normalizeYouTubeUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toContain("youtube.com");
    expect(normalizeYouTubeUrl("https://youtu.be/dQw4w9WgXcQ")).toContain(
      "youtu.be",
    );
    expect(
      normalizeYouTubeUrl("https://music.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toContain("music.youtube.com");
    expect(
      normalizeYouTubeUrl("https://www.youtube.com/shorts/dQw4w9WgXcQ"),
    ).toContain("/shorts/");
  });

  it("rejects non-YouTube and malformed URLs", () => {
    expect(normalizeYouTubeUrl("https://example.com/watch?v=abc")).toBeNull();
    expect(normalizeYouTubeUrl("not a url")).toBeNull();
    expect(normalizeYouTubeUrl("ftp://youtube.com/watch?v=abc")).toBeNull();
    expect(normalizeYouTubeUrl("https://youtube.com/")).toBeNull();
  });
});

describe("validateTrimRange", () => {
  it("returns a valid range", () => {
    expect(validateTrimRange(1.5, 9.5, 20)).toEqual({ start: 1.5, end: 9.5 });
  });

  it("clamps values slightly beyond the duration", () => {
    expect(validateTrimRange(0, 20.2, 20)).toEqual({ start: 0, end: 20 });
  });

  it("rejects invalid ranges", () => {
    expect(() => validateTrimRange(-1, 5, 20)).toThrow();
    expect(() => validateTrimRange(10, 5, 20)).toThrow();
    expect(() => validateTrimRange(1, 1.2, 20)).toThrow(/minimal/i);
    expect(() => validateTrimRange(1, 25, 20)).toThrow(/durasi/i);
  });
});

describe("trimRequestSchema", () => {
  it("validates start/end numbers", () => {
    expect(trimRequestSchema.safeParse({ start: 0, end: 5 }).success).toBe(true);
    expect(trimRequestSchema.safeParse({ start: 5, end: 5 }).success).toBe(false);
    expect(trimRequestSchema.safeParse({ start: "0", end: 5 }).success).toBe(
      false,
    );
  });
});
