import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveTheme, THEME_KEY, THEME_SCRIPT } from "./theme";

describe("resolveTheme", () => {
  it("prefers what the person saved", () => {
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
  });

  it("follows the system otherwise, ignoring junk", () => {
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme("blue", false)).toBe("light");
  });
});

describe("THEME_SCRIPT", () => {
  afterEach(() => vi.unstubAllGlobals());

  function run(saved: string | null, systemDark: boolean) {
    const root = { dataset: {} as Record<string, string> };
    vi.stubGlobal("document", { documentElement: root });
    vi.stubGlobal("localStorage", { getItem: (key: string) => (key === THEME_KEY ? saved : null) });
    vi.stubGlobal("matchMedia", () => ({ matches: systemDark, addEventListener: () => {} }));
    new Function(THEME_SCRIPT)();
    return root.dataset.theme;
  }

  it("applies the same rule as resolveTheme", () => {
    for (const saved of [null, "light", "dark", "blue"])
      for (const systemDark of [false, true])
        expect(run(saved, systemDark)).toBe(resolveTheme(saved, systemDark));
  });
});
