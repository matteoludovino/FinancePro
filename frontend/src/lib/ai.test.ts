import { describe, expect, it } from "vitest";
import { pendingCount, SUGGESTIONS } from "./ai";
import type { AiGroup } from "./types";

const group = (ids: number[]): AiGroup => ({
  merchant: "Pet Feliz",
  category_id: 1,
  confidence: "high",
  transaction_ids: ids,
  total_cents: -100,
  example: "PET FELIZ",
});

describe("pendingCount", () => {
  it("counts transactions, not merchants", () => {
    expect(pendingCount([group([1, 2, 3]), group([4])])).toBe(4);
    expect(pendingCount([])).toBe(0);
  });
});

it("lives under the transactions key, so changes to transactions refresh it", () => {
  expect(SUGGESTIONS[0]).toBe("transactions");
});
