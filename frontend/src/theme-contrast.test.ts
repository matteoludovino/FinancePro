import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Reads the tokens from globals.css itself, so a changed color can't drift past WCAG AA unnoticed.
const css = readFileSync(new URL("./app/globals.css", import.meta.url), "utf8");

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}

const light = block(":root");
const themes = { light, dark: { ...light, ...block('[data-theme="dark"]') } };

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = ["background", "surface", "surface-muted"];
const TEXT: [string, string[]][] = [
  ["foreground", [...SURFACES, "surface-strong", "selected"]],
  ["foreground-soft", [...SURFACES, "surface-strong", "ai-soft"]],
  ["muted", [...SURFACES, "surface-strong", "ai-soft"]],
  ["primary", [...SURFACES, "selected"]],
  ["inflow-text", SURFACES],
  ["outflow-text", SURFACES],
  ["danger", [...SURFACES, "danger-soft"]],
  ["warning", [...SURFACES, "warning-soft"]],
  ["ai", [...SURFACES, "ai-soft"]],
  ["primary-foreground", ["primary", "primary-hover"]],
  ["danger-foreground", ["danger", "danger-hover"]],
  ["ai-foreground", ["ai"]],
  ["balance-foreground", ["balance"]],
  ["balance-muted", ["balance"]],
  ["accent", ["balance"]],
  ["accent-foreground", ["accent"]],
  ["chart-axis", ["surface"]],
];
// Non-text: form-field borders, chart marks and the focus ring need 3:1 (WCAG 1.4.11).
const GRAPHICS: [string, string[]][] = [
  ["border-strong", SURFACES],
  ["inflow", ["surface"]],
  ["outflow", ["surface"]],
  ["warning-strong", ["surface"]],
  ["primary", ["surface"]],
];

describe.each(Object.entries(themes))("%s theme", (_, tokens) => {
  const pairs = (list: [string, string[]][]) =>
    list.flatMap(([fg, bgs]) => bgs.map((bg) => [fg, bg, tokens[fg], tokens[bg]] as const));

  it.each(pairs(TEXT))("text %s on %s is at least 4.5:1", (_fg, _bg, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(pairs(GRAPHICS))("%s on %s is at least 3:1", (_fg, _bg, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(3);
  });
});
