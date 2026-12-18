import { describe, expect, it } from "vitest";
import { fromFirstActivity, savedShare } from "./dashboard";

const m = (month: string, income: number, expense: number) => ({
  month,
  income_cents: income,
  expense_cents: expense,
});

describe("fromFirstActivity", () => {
  it("drops the empty months before the first statement and keeps later gaps", () => {
    const months = [m("2026-01", 0, 0), m("2026-02", 0, 0), m("2026-03", 0, 500), m("2026-04", 0, 0)];
    expect(fromFirstActivity(months).map((x) => x.month)).toEqual(["2026-03", "2026-04"]);
  });

  it("is empty when nothing happened", () => {
    expect(fromFirstActivity([m("2026-01", 0, 0)])).toEqual([]);
  });
});

describe("savedShare", () => {
  it("is the share of income not spent", () => {
    expect(savedShare(10_000, 7_500)).toBe(25);
    expect(savedShare(10_000, 12_000)).toBe(-20);
  });

  it("is null without income, so the page can hide it", () => {
    expect(savedShare(0, 3_000)).toBeNull();
  });
});
