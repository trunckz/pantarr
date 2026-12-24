import { describe, expect, it } from "vitest";
import { nextMonday } from "./dates";

describe("nextMonday", () => {
  it("is the next Monday of the local calendar, whatever the hour", () => {
    for (const hour of [0, 1, 12, 23]) {
      expect(nextMonday(new Date(2026, 11, 24, hour, 30))).toBe("2026-12-28");   // Thursday
      expect(nextMonday(new Date(2026, 11, 27, hour, 30))).toBe("2026-12-28");   // Sunday
      expect(nextMonday(new Date(2026, 11, 28, hour, 30))).toBe("2027-01-04");   // Monday: the following one
    }
  });
});
