import { describe, expect, it } from "vitest";
import i18n, { directionOf } from ".";

describe("i18n", () => {
  it("shows the English sentence when there is no translation", () => {
    expect(i18n.t("A sentence nobody translated")).toBe("A sentence nobody translated");
    expect(i18n.t("Welcome back, {{name}}", { name: "Sara" })).toBe("Welcome back, Sara");
  });

  it("marks the page with the language and its direction", () => {
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(directionOf("unknown")).toBe("ltr");
  });
});

describe("French", () => {
  it("translates the menu and falls back to English for the rest", async () => {
    await i18n.changeLanguage("fr");
    expect(i18n.t("Dashboard")).toBe("Tableau de bord");
    expect(i18n.t("A sentence nobody translated")).toBe("A sentence nobody translated");
    expect(document.documentElement.lang).toBe("fr");
    await i18n.changeLanguage("en");
  });
});

describe("Arabic", () => {
  it("is written right to left", async () => {
    await i18n.changeLanguage("ar");
    expect(i18n.t("Log out")).toBe("تسجيل الخروج");
    expect(document.documentElement.dir).toBe("rtl");
    await i18n.changeLanguage("en");
    expect(document.documentElement.dir).toBe("ltr");
  });
});
