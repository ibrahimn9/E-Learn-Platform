import { describe, expect, it } from "vitest";
import fr from "./fr.json";
import ar from "./ar.json";

// every source file, as text, to find the sentences passed to t()
const sources = import.meta.glob(["../**/*.{js,jsx}", "!../**/*.test.{js,jsx}", "!../test/**"], {
  query: "?raw",
  import: "default",
  eager: true,
});

const CALL = /\bt\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g;

/** The literal keys given to t(), with the file each one is in. */
const usedKeys = () =>
  Object.entries(sources).flatMap(([path, text]) =>
    [...String(text).matchAll(CALL)].map((match) => ({
      path,
      key: (match[1] ?? match[2]).replace(/\\(["'])/g, "$1"),
    }))
  );

// a sentence, or the "_other" form of a plural
const has = (catalogue, key) => key in catalogue || `${key}_other` in catalogue;

describe("translation catalogues", () => {
  const keys = usedKeys();

  it("finds the sentences of the screens", () => {
    expect(keys.length).toBeGreaterThan(100);
  });

  it.each([
    ["French", fr],
    ["Arabic", ar],
  ])("has every sentence in %s", (_, catalogue) => {
    const missing = keys.filter(({ key }) => !has(catalogue, key));
    expect(missing).toEqual([]);
  });
});
