import { afterEach, describe, expect, it } from "vitest";
import i18n from ".";
import { translateMessage } from "./messages";

const t = (key, values) => i18n.t(key, values);

describe("translateMessage", () => {
  afterEach(() => i18n.changeLanguage("en"));

  it("leaves English messages as they are", () => {
    expect(translateMessage(t, "Full name is required")).toBe("Full name is required");
    expect(translateMessage(t, "Title must be at most 255 characters")).toBe(
      "Title must be at most 255 characters"
    );
    expect(translateMessage(t, undefined)).toBeUndefined();
  });

  it("translates a built message through its template and its label", async () => {
    i18n.addResourceBundle("fr", "translation", {
      "{{label}} must be at most {{max}} characters": "{{label}} : {{max}} caractères au plus",
      "Test label": "Libellé de test",
    });
    await i18n.changeLanguage("fr");
    expect(translateMessage(t, "Test label must be at most 30 characters")).toBe(
      "Libellé de test : 30 caractères au plus"
    );
  });

  it("does not confuse a length with a size or a number", () => {
    const keys = [];
    const spy = (key, values) => {
      keys.push(key);
      return key === "{{label}} must be at most {{max}} MB"
        ? `${values.label} ≤ ${values.max} Mo`
        : key;
    };
    expect(translateMessage(spy, "Picture must be at most 2 MB")).toBe("Picture ≤ 2 Mo");
  });
});
