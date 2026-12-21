import { describe, expect, it } from "vitest";
import { dayToDate, startOfMonth, startOfNextMonth, suggestedDay } from "@/app/lib/months";

describe("months", () => {
  it("keeps the picked day in any time zone", () => {
    expect(dayToDate("2026-12-01").toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(startOfMonth(dayToDate("2026-12-01")).toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });

  it("moves to the next year after December", () => {
    expect(startOfNextMonth(dayToDate("2026-12-31")).toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });

  it("suggests today, even late at night", () => {
    const lateEvening = new Date(2026, 11, 20, 23, 30);
    expect(suggestedDay(lateEvening, lateEvening)).toBe("2026-12-20");
  });

  it("suggests the first day of another month", () => {
    expect(suggestedDay(new Date(2026, 1, 28), new Date(2026, 11, 20))).toBe("2026-02-01");
  });
});
