// @ts-check
const { test, expect } = require("@playwright/test");
const { MODULE, names, fixture, nextMonth, openFromMenu } = require("./support");

/**
 * The section of a teacher page that holds one module.
 * @param {import("@playwright/test").Page} page
 */
const moduleSection = (page) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: MODULE, level: 1 }) });

// The editor of the module builds its course: a chapter with a document, a
// quiz with one question, and an assignment. The student journey uses them.
test("teacher fills a module with a chapter, a quiz and an assignment", async ({ page }) => {
  await test.step("add a chapter and a document", async () => {
    await openFromMenu(page, "My Courses");
    await moduleSection(page).getByRole("button", { name: "Add a chapter" }).click();
    let dialog = page.getByRole("dialog", { name: "Add a chapter" });
    await dialog.getByLabel("Title").fill(names.chapter);
    await dialog.getByLabel("Description").fill("Requirements, use cases and user stories");
    await dialog.getByRole("button", { name: "Add chapter" }).click();
    await expect(dialog).toBeHidden();

    const chapter = page.locator("article").filter({ hasText: names.chapter });
    await chapter.getByRole("button", { name: "Add document" }).click();
    dialog = page.getByRole("dialog", { name: `Add a document to "${names.chapter}"` });
    await dialog.getByLabel("Title").fill(names.document);
    await dialog.getByLabel("Description").fill("Lecture notes");
    await dialog.getByLabel("Type").selectOption({ index: 1 });
    await dialog.getByLabel("File").setInputFiles(fixture("statement.pdf"));
    await dialog.getByRole("button", { name: "Add document" }).click();
    await expect(dialog).toBeHidden();
    await expect(chapter.getByText(names.document)).toBeVisible();
  });

  await test.step("create a quiz with one question", async () => {
    await openFromMenu(page, "Quiz");
    await moduleSection(page).getByRole("button", { name: "Create a quiz" }).click();
    let dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill(names.quiz);
    await dialog.getByLabel("Duration (minutes)").fill("15");
    await dialog.getByLabel("Deadline", { exact: true }).fill(nextMonth());
    await dialog.getByRole("button", { name: "Add quiz" }).click();
    await expect(dialog).toBeHidden();

    const quiz = page.locator("article").filter({ hasText: names.quiz });
    await quiz.getByRole("button", { name: "Questions" }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Add question" }).click();
    await dialog.getByLabel("Question").fill("Which diagram shows the actors of a system?");
    await dialog.getByLabel("Option 1").fill("Use case diagram");
    await dialog.getByLabel("Option 2").fill("Sequence diagram");
    await dialog.getByRole("checkbox", { name: "Correct" }).first().check();
    await dialog.locator('button[type="submit"]').click();
    await expect(dialog.getByText("Which diagram shows the actors of a system?")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  await test.step("publish an assignment", async () => {
    await openFromMenu(page, "Homework");
    await moduleSection(page).getByRole("button", { name: "Create an assignment" }).click();
    const dialog = page.getByRole("dialog", { name: "Create an assignment" });
    await dialog.getByLabel("Name").fill(names.assignment);
    await dialog.getByLabel("Description").fill("Write the use cases of a library system");
    await dialog.getByLabel("Deadline").fill(nextMonth());
    await dialog.getByLabel("Statement").setInputFiles(fixture("statement.pdf"));
    await dialog.locator('button[type="submit"]').click();
    await expect(dialog).toBeHidden();
    await expect(moduleSection(page).getByText(names.assignment)).toBeVisible();
  });
});
