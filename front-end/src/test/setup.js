import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// unmount what a test rendered, so the next one starts from an empty page
afterEach(() => cleanup());
