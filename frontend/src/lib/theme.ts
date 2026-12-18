export type Theme = "light" | "dark";

export const THEME_KEY = "financepro:theme";

/** A choice the person saved wins; otherwise the system's preference. */
export function resolveTheme(saved: string | null, systemDark: boolean): Theme {
  if (saved === "light" || saved === "dark") return saved;
  return systemDark ? "dark" : "light";
}

/** Runs in <head> before the first paint, so a dark page never flashes light. It also follows the
 * system while the person hasn't picked a theme. Same rule as resolveTheme (checked by a test). */
export const THEME_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_KEY)},m=matchMedia("(prefers-color-scheme: dark)");function a(){var s=localStorage.getItem(k);document.documentElement.dataset.theme=s==="light"||s==="dark"?s:m.matches?"dark":"light"}a();m.addEventListener("change",a)}catch(e){}})()`;
