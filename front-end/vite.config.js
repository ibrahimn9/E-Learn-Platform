// vitest/config is vite's defineConfig plus the `test` options
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // libraries change less often than the app: their own files stay cached across deploys
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          query: ["@tanstack/react-query", "axios"],
          forms: ["react-hook-form", "@hookform/resolvers", "zod"],
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.js"],
    // tests look at markup and roles, not at styles
    css: false,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{js,jsx}"],
      // pages and the routing around them are run by the end-to-end journeys (e2e/)
      exclude: [
        "src/test/**",
        "src/**/*.test.{js,jsx}",
        "src/main.jsx",
        "src/App.jsx",
        "src/areas/**",
        "src/pages/**",
      ],
      reporter: ["text-summary", "json-summary", "html", "lcov"],
      // floors, a little under the current figures: raise them as tests are added
      thresholds: { lines: 80, statements: 80, functions: 72, branches: 82 },
    },
  },
});
