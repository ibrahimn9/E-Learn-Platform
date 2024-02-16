// @ts-check
const { test, expect } = require("@playwright/test");
const { accounts } = require("./support");

// Signs each role in once through the sign-in page and keeps its session
// cookie for the journeys (.auth/<role>.json).
for (const [role, account] of Object.entries(accounts)) {
  test(`${role} signs in`, async ({ page }) => {
    await page.goto("/auth");
    await page.getByLabel("School email").fill(account.email);
    await page.getByLabel("Password").fill(account.password);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(new RegExp(`/${role}/\\d+`));
    await page.context().storageState({ path: `.auth/${role}.json` });
  });
}
