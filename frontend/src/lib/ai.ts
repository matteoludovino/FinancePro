import type { AiGroup } from "@/lib/types";

/** Under "transactions": anything that changes transactions (import, categorizing, undo) already
 * invalidates that prefix, which keeps the suggestions and the menu's counter fresh. */
export const SUGGESTIONS = ["transactions", "ai-suggestions"] as const;

/** Transactions waiting for a decision, the number the dashboard shows too. */
export function pendingCount(groups: AiGroup[]): number {
  return groups.reduce((sum, group) => sum + group.transaction_ids.length, 0);
}
