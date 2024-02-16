// @ts-check
const { defineConfig, devices } = require("@playwright/test");

/*
 * The journeys run against a real API and database. By default Playwright
 * starts both apps itself: the API (`npm start` in back-end, which needs a
 * migrated and seeded database) and the production build of the front-end
 * (`vite preview`). Set E2E_BASE_URL to test apps that are already running,
 * such as the docker compose stack (E2E_BASE_URL=http://localhost:5173).
 */
const CI = !!process.env.CI;
const baseURL = process.env.E2E_BASE_URL || "http://localhost:4173";
const apiURL = process.env.E2E_API_URL || "http://localhost:3000/api/v1";

// one id per run, shared by every worker: the names of what a run creates
// never clash with an earlier run on the same database
process.env.E2E_RUN_ID ||= Date.now().toString(36);

const project = (name, dependencies, storageState) => ({
  name,
  testMatch: `${name}.spec.js`,
  dependencies,
  use: { ...devices["Desktop Chrome"], ...(storageState && { storageState }) },
});

module.exports = defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  // the journeys share one database and build on each other: one at a time
  workers: 1,
  reporter: CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  metadata: { apiURL },
  // the admin prepares the classes, the teacher fills the module, the student uses it
  projects: [
    project("auth", []),
    project("admin", ["auth"], ".auth/admin.json"),
    project("teacher", ["auth"], ".auth/teacher.json"),
    project("student", ["teacher"], ".auth/student.json"),
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : [
        {
          command: "npm start",
          cwd: "../back-end",
          url: `${apiURL}/health`,
          reuseExistingServer: !CI,
          timeout: 60_000,
        },
        {
          command: "npm run preview -- --port 4173 --strictPort",
          cwd: "../front-end",
          url: baseURL,
          reuseExistingServer: !CI,
          timeout: 60_000,
        },
      ],
});
