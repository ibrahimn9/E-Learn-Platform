import { afterEach, describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18n from "../../i18n";
import LanguageSelect from "./LanguageSelect";

describe("LanguageSelect", () => {
  afterEach(() => act(() => i18n.changeLanguage("en")));

  it("switches the language and remembers it", async () => {
    const user = userEvent.setup();
    render(<LanguageSelect />);

    await user.selectOptions(screen.getByRole("combobox", { name: "Language" }), "Français");
    expect(i18n.resolvedLanguage).toBe("fr");
    expect(localStorage.getItem("elearn-language")).toBe("fr");
    expect(screen.getByRole("combobox", { name: "Langue" })).toHaveValue("fr");
  });
});
