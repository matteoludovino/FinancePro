import { describe, expect, it } from "vitest";
import { filtersFromUrl, uncategorizedLink } from "./filters";

const parse = (query: string) => filtersFromUrl(new URLSearchParams(query), "2026-12");

describe("filtersFromUrl", () => {
  it("round-trips the dashboard link", () => {
    const link = uncategorizedLink("2026-11");
    expect(parse(link.split("?")[1])).toEqual({ month: "2026-11", account: "", category: "none", q: "" });
  });

  it("falls back to the current month and every category", () => {
    expect(parse("")).toEqual({ month: "2026-12", account: "", category: "", q: "" });
    expect(parse("mes=2026-13&categoria=x")).toMatchObject({ month: "2026-12", category: "" });
    expect(parse("mes=../../x")).toMatchObject({ month: "2026-12" });
  });
});
