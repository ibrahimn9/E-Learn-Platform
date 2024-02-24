/*
 * The colour theme: the user's preference ("system", "light" or "dark") is
 * kept in localStorage; "system" follows the operating system. The `dark`
 * class on <html> switches the CSS variables of src/index.css.
 *
 * index.html applies the stored theme before the first paint with the same
 * rules, so a dark page never flashes white.
 */
export const THEME_KEY = "elearn-theme";

/** @typedef {"system" | "light" | "dark"} ThemePreference */
/** @type {ThemePreference[]} */
export const THEME_PREFERENCES = ["system", "light", "dark"];

const darkQuery = () => window.matchMedia?.("(prefers-color-scheme: dark)");

/** @returns {ThemePreference} */
export const storedPreference = () => {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return THEME_PREFERENCES.includes(/** @type {any} */ (value))
      ? /** @type {ThemePreference} */ (value)
      : "system";
  } catch {
    return "system"; // storage blocked: follow the system
  }
};

/**
 * @param {ThemePreference} preference
 * @returns {"light" | "dark"}
 */
export const resolveTheme = (preference) => {
  if (preference !== "system") return preference;
  return darkQuery()?.matches ? "dark" : "light";
};

/** Sets the class and the native colour scheme (scrollbars, form controls) of the page. */
export const applyTheme = (/** @type {ThemePreference} */ preference) => {
  const theme = resolveTheme(preference);
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  return theme;
};

let preference = storedPreference();
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

/** Saves and applies a preference, and updates every component that shows the theme. */
export const setThemePreference = (/** @type {ThemePreference} */ next) => {
  preference = next;
  try {
    if (next === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, next);
  } catch {
    // storage blocked: the choice lasts until the page is closed
  }
  applyTheme(next);
  notify();
};

/** For useSyncExternalStore: the OS switching theme matters while the preference is "system". */
export const subscribeToTheme = (/** @type {() => void} */ listener) => {
  listeners.add(listener);
  const query = darkQuery();
  const onSystemChange = () => {
    if (preference !== "system") return;
    applyTheme("system");
    listener();
  };
  query?.addEventListener?.("change", onSystemChange);
  return () => {
    listeners.delete(listener);
    query?.removeEventListener?.("change", onSystemChange);
  };
};

/** "preference:theme", e.g. "system:dark": a string, so React compares snapshots by value. */
export const themeSnapshot = () => `${preference}:${resolveTheme(preference)}`;
