import { describe, expect, it } from "vitest";
import { getBudgetProgress } from "@/app/lib/budget";

describe("getBudgetProgress", () => {
  it("compares the amount with the share of the income", () => {
    expect(getBudgetProgress("NEEDS", 250, 1000)).toEqual({
      target: 500,
      remaining: 250,
      progress: 0.5,
      isOverspent: false,
    });
    expect(getBudgetProgress("INCOME", 1000, 1000)).toBeNull();
  });

  it("warns about spending too much, but not about saving more", () => {
    expect(getBudgetProgress("WANTS", 300.01, 1000)).toMatchObject({ remaining: -0.01, progress: 1, isOverspent: true });
    expect(getBudgetProgress("RESERVES", 200, 1000)).toMatchObject({ remaining: -100, isOverspent: false });
    expect(getBudgetProgress("WANTS", 300, 1000)).toMatchObject({ remaining: 0, isOverspent: false });
  });

  it("works in a month without income", () => {
    expect(getBudgetProgress("NEEDS", 0, 0)).toMatchObject({ progress: 0, isOverspent: false });
    expect(getBudgetProgress("NEEDS", 20, 0)).toMatchObject({ progress: 1, isOverspent: true });
  });
});
