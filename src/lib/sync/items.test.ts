import { describe, expect, it } from "vitest";

import { watermarkFrom } from "./watermark";

describe("watermarkFrom", () => {
  it("uses the oldest updatedAt minus 15 seconds", () => {
    const oldest = new Date("2026-12-03T12:00:00.000Z");
    const newer = new Date("2026-12-03T12:05:00.000Z");
    expect(watermarkFrom([newer, oldest])).toBe("2026-12-03T11:59:45.000Z");
  });

  it("falls back to now minus 15 seconds when the feed is empty", () => {
    const now = new Date("2026-12-03T12:00:30.000Z");
    expect(watermarkFrom([], now)).toBe("2026-12-03T12:00:15.000Z");
  });
});
