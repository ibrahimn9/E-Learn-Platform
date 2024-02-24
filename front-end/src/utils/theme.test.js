import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  THEME_KEY,
  applyTheme,
  resolveTheme,
  setThemePreference,
  storedPreference,
  subscribeToTheme,
  themeSnapshot,
} from "./theme";

/** A system set to dark or light, with a way to flip it. */
const mockSystem = (dark) => {
  const listeners = new Set();
  const query = {
    matches: dark,
    addEventListener: (_, listener) => listeners.add(listener),
    removeEventListener: (_, listener) => listeners.delete(listener),
  };
  window.matchMedia = vi.fn(() => query);
  return {
    flip: (next) => {
      query.matches = next;
      listeners.forEach((listener) => listener());
    },
  };
};

const root = document.documentElement;

describe("theme", () => {
  beforeEach(() => {
    localStorage.clear();
    root.classList.remove("dark");
  });
  afterEach(() => {
    delete window.matchMedia;
    setThemePreference("system");
  });

  it("follows the system unless the user chose", () => {
    expect(storedPreference()).toBe("system");
    mockSystem(true);
    expect(resolveTheme("system")).toBe("dark");
    expect(resolveTheme("light")).toBe("light");
  });

  it("ignores a stored value it does not know", () => {
    localStorage.setItem(THEME_KEY, "purple");
    expect(storedPreference()).toBe("system");
  });

  it("sets the dark class and the native colour scheme", () => {
    expect(applyTheme("dark")).toBe("dark");
    expect(root).toHaveClass("dark");
    expect(root.style.colorScheme).toBe("dark");
    applyTheme("light");
    expect(root).not.toHaveClass("dark");
  });

  it("saves a choice, forgets it for system, and tells subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToTheme(listener);

    setThemePreference("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(themeSnapshot()).toBe("dark:dark");
    expect(listener).toHaveBeenCalledTimes(1);

    setThemePreference("system");
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
    unsubscribe();
  });

  it("switches with the system while the preference is system", () => {
    const system = mockSystem(false);
    const listener = vi.fn();
    const unsubscribe = subscribeToTheme(listener);

    system.flip(true);
    expect(root).toHaveClass("dark");
    expect(themeSnapshot()).toBe("system:dark");
    expect(listener).toHaveBeenCalled();

    setThemePreference("light");
    listener.mockClear();
    system.flip(false);
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });
});
