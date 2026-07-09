import { afterEach, describe, expect, test, vi } from "vitest";
import { formatAddedAt, formatDuration } from "@/lib/format";

describe("formatDuration", () => {
  test("formats milliseconds as minutes and zero-padded seconds", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(999)).toBe("0:00");
    expect(formatDuration(61_000)).toBe("1:01");
    expect(formatDuration(3_599_000)).toBe("59:59");
  });
});

describe("formatAddedAt", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("labels tracks added today", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-09T18:00:00Z"));

    expect(formatAddedAt("2026-07-09T01:00:00Z")).toBe("Added today");
  });

  test("labels tracks added yesterday", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-09T18:00:00Z"));

    expect(formatAddedAt("2026-07-08T12:00:00Z")).toBe("Added yesterday");
  });

  test("labels older tracks by day count", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-09T18:00:00Z"));

    expect(formatAddedAt("2026-07-05T17:59:59Z")).toBe("Added 4 days ago");
  });
});
