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
