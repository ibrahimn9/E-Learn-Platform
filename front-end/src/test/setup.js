import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// unmount what a test rendered, so the next one starts from an empty page
afterEach(() => cleanup());

// jsdom has no media queries: every query is "not matching" (a narrow
// screen), and a test can fire "change" on the object it got
if (!window.matchMedia) {
  window.matchMedia = (query) => {
    const target = new EventTarget();
    return Object.assign(target, { matches: false, media: query, onchange: null });
  };
}
