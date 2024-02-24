import { useSyncExternalStore } from "react";
import { setThemePreference, subscribeToTheme, themeSnapshot } from "../utils/theme";

/**
 * The theme preference ("system", "light", "dark"), the theme shown
 * ("light" or "dark"), and setters. Every component using it updates together.
 */
const useTheme = () => {
  const [preference, theme] =
    /** @type {[import("../utils/theme").ThemePreference, "light" | "dark"]} */ (
      /** @type {unknown} */ (useSyncExternalStore(subscribeToTheme, themeSnapshot).split(":"))
    );
  return {
    preference,
    theme,
    setPreference: setThemePreference,
    /** Light to dark and back: an explicit choice, whatever the system says. */
    toggle: () => setThemePreference(theme === "dark" ? "light" : "dark"),
  };
};

export default useTheme;
