import type { FlowMonth } from "@/lib/types";

/** Drops the empty months before the first statement: a demo with six months shows six, not twelve
 * with half of them blank. Empty months after activity stay, they mean something. */
export function fromFirstActivity(months: FlowMonth[]): FlowMonth[] {
  const first = months.findIndex((m) => m.income_cents !== 0 || m.expense_cents !== 0);
  return first === -1 ? [] : months.slice(first);
}

/** Share of the month's income left after spending, or null when there was no income to measure. */
export function savedShare(incomeCents: number, expenseCents: number): number | null {
  if (incomeCents <= 0) return null;
  return Math.round(((incomeCents - expenseCents) / incomeCents) * 100);
}
