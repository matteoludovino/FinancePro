export type Filters = { month: string; account: string; category: string; q: string };

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Lançamentos can open on a month and on the uncategorized ones (?mes=2026-12&categoria=sem), the
 * dashboard's "Revisar" link; anything malformed falls back to the current month, all categories. */
export function filtersFromUrl(params: { get(name: string): string | null }, today: string): Filters {
  const month = params.get("mes");
  return {
    month: month && MONTH.test(month) ? month : today,
    account: "",
    category: params.get("categoria") === "sem" ? "none" : "",
    q: "",
  };
}

export function uncategorizedLink(month: string): string {
  return `/lancamentos?mes=${month}&categoria=sem`;
}
