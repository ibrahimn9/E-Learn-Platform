// @ts-check
const { test, expect } = require("@playwright/test");
const { MODULE, names, fixture } = require("./support");

// The student opens the module the teacher filled, reads the chapter, takes
// the quiz and hands in the assignment.
test("student takes the quiz and hands in the assignment", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: new RegExp(MODULE) })
    .first()
    .click();
  const tabs = page.getByRole("navigation", { name: "Module content" });

  await test.step("read the new chapter", async () => {
    await expect(page.getByText(names.chapter).first()).toBeVisible();
  });

  await test.step("take the quiz", async () => {
    await tabs.getByRole("link", { name: "Quiz" }).click();
    const card = page.locator("div.shadow-md").filter({ hasText: names.quiz });
    await card.getByRole("button", { name: "Start" }).click();

    const dialog = page.getByRole("dialog", { name: names.quiz });
    await expect(dialog.getByText(/Time left: 1[45]:\d\d/)).toBeVisible();
    await dialog.getByRole("checkbox", { name: "Use case diagram" }).click();
    await expect(dialog.getByRole("checkbox", { name: "Use case diagram" })).toBeChecked();
    await dialog.getByRole("button", { name: "Send Answers" }).click();
    await expect(dialog).toBeHidden();

    // the right answer is worth the question's single point
    await expect(card.getByText("Score: 1")).toBeVisible();
  });

  await test.step("hand in the assignment", async () => {
    await tabs.getByRole("link", { name: "Assignments" }).click();
    const card = page.locator("article").filter({ hasText: names.assignment });
    await expect(card).toContainText("Not handed in");
    await card.getByRole("button", { name: "See details" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Your work").setInputFiles(fixture("work.pdf"));
    await dialog.getByRole("button", { name: "Hand in" }).click();
    await expect(dialog).toBeHidden();
    await expect(card).toContainText("Handed in");
    await expect(card.getByRole("link", { name: "See my work" })).toBeVisible();
  });
});
