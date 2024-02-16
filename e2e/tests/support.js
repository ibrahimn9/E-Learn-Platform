// @ts-check
const { expect } = require("@playwright/test");

/** Suffix of everything this run creates (see playwright.config.js). */
const RUN = process.env.E2E_RUN_ID || "local";

/** Accounts made by `npm run db:seed`; override them like the seed script does. */
const accounts = {
  admin: {
    email: process.env.SEED_ADMIN_EMAIL || "admin@elearn.local",
    password: process.env.SEED_ADMIN_PASSWORD || "Admin12345",
  },
  teacher: {
    email: process.env.SEED_TEACHER_EMAIL || "teacher@elearn.local",
    password: process.env.SEED_TEACHER_PASSWORD || "Teacher12345",
    fullName: process.env.SEED_TEACHER_NAME || "Demo Teacher",
  },
  student: {
    email: process.env.SEED_STUDENT_EMAIL || "student@elearn.local",
    password: process.env.SEED_STUDENT_PASSWORD || "Student12345",
  },
};

/** The seeded module the teacher fills and the student follows. */
const MODULE = process.env.E2E_MODULE || "Software Engineering";

/** What the teacher journey creates and the student journey uses. */
const names = {
  chapter: `E2E chapter ${RUN}`,
  document: `E2E document ${RUN}`,
  quiz: `E2E quiz ${RUN}`,
  assignment: `E2E assignment ${RUN}`,
};

/** A file from e2e/fixtures, for setInputFiles. */
const fixture = (name) => `${__dirname}/../fixtures/${name}`;

/** A `datetime-local` value one month ahead. */
const nextMonth = () => {
  const date = new Date(Date.now() + 30 * 24 * 3600 * 1000);
  date.setSeconds(0, 0);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};

/**
 * Picks options of a SelectMenu inside `scope` (a dialog): opens the menu
 * named `label`, clicks each option, and closes the menu if it stays open.
 * @param {import("@playwright/test").Locator} scope
 * @param {string} label
 * @param {string[]} options
 */
const pick = async (scope, label, options) => {
  const page = scope.page();
  await scope.getByRole("button", { name: label }).click();
  for (const option of options) {
    await page.getByRole("option", { name: option, exact: true }).click();
  }
  if (await page.getByRole("listbox").isVisible()) await page.keyboard.press("Escape");
};

/**
 * Confirms the "are you sure" dialog opened by a delete button.
 * @param {import("@playwright/test").Page} page
 */
const confirm = async (page) => {
  const dialog = page.getByRole("dialog").last();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(dialog).toBeHidden();
};

/**
 * Opens a page of the signed-in user's area from its main menu ("/" leads to
 * their home page).
 * @param {import("@playwright/test").Page} page
 * @param {string} link  the menu entry, e.g. "Cohorts"
 */
const openFromMenu = async (page, link) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: link }).click();
};

module.exports = {
  RUN,
  accounts,
  MODULE,
  names,
  fixture,
  nextMonth,
  pick,
  confirm,
  openFromMenu,
};
