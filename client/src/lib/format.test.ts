import { describe, expect, it } from "vitest";
import {
  formatTime,
  formatTimePrecise,
  parseTimeInput,
} from "./format";

describe("parseTimeInput", () => {
  it("parses seconds", () => {
    expect(parseTimeInput("12")).toBe(12);
    expect(parseTimeInput("12.345")).toBe(12.345);
    expect(parseTimeInput("12,5")).toBe(12.5);
  });

  it("parses mm:ss and hh:mm:ss", () => {
    expect(parseTimeInput("01:23")).toBe(83);
    expect(parseTimeInput("01:23.500")).toBe(83.5);
    expect(parseTimeInput("1:02:03")).toBe(3723);
    expect(parseTimeInput("1:02:03.250")).toBe(3723.25);
  });

  it("rejects invalid values", () => {
    expect(parseTimeInput("")).toBeNull();
    expect(parseTimeInput("abc")).toBeNull();
    expect(parseTimeInput("01:75")).toBeNull();
    expect(parseTimeInput("1:75:00")).toBeNull();
    expect(parseTimeInput("1:2:3:4")).toBeNull();
  });
});

describe("formatting", () => {
  it("formats coarse time", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(65)).toBe("1:05");
    expect(formatTime(3725)).toBe("1:02:05");
  });

  it("formats precise time", () => {
    expect(formatTimePrecise(0)).toBe("00:00.000");
    expect(formatTimePrecise(83.5)).toBe("01:23.500");
    expect(formatTimePrecise(3723.25)).toBe("1:02:03.250");
  });
});
