import { afterEach, describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { setThemePreference } from "../../utils/theme";
import ThemeToggle from "./ThemeToggle";

describe("ThemeToggle", () => {
  afterEach(() => act(() => setThemePreference("system")));

  it("switches to dark and back, saying what a click will do", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);

    await user.click(screen.getByRole("button", { name: "Switch to the dark theme" }));
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("elearn-theme")).toBe("dark");

    await user.click(screen.getByRole("button", { name: "Switch to the light theme" }));
    expect(document.documentElement).not.toHaveClass("dark");
  });
});
