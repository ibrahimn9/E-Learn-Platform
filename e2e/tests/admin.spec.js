// @ts-check
const { test, expect } = require("@playwright/test");
const { RUN, accounts, confirm, openFromMenu, pick } = require("./support");

// The admin opens a new group in the 2CS class and imports its students
// from a CSV file, then removes what the run created.
test("admin creates a cohort and imports its students", async ({ page }, testInfo) => {
  const apiURL = testInfo.config.metadata.apiURL;
  // a group number this database has not used yet
  const classes = (await (await page.request.get(`${apiURL}/classes`)).json()).data;
  const cls = classes.find((item) => item.name === "2CS");
  expect(cls, "the seed creates the 2CS class").toBeTruthy();
  const cohorts = (await (await page.request.get(`${apiURL}/cohorts`)).json()).data;
  const used = new Set(
    cohorts
      .filter((c) => c.name === cls.name && c.specialty === cls.specialty)
      .map((c) => c.groupNumber)
  );
  const group = [...Array(99).keys()].map((n) => 99 - n).find((n) => !used.has(n));
  const cohortName = `2CS group ${group}`;

  await test.step("add the cohort", async () => {
    await openFromMenu(page, "Cohorts");
    await page.getByRole("button", { name: "Add cohort" }).click();
    const dialog = page.getByRole("dialog", { name: "Add a cohort" });
    await pick(dialog, "Class", [`2CS/${cls.specialty}`]);
    await dialog.getByLabel("Group number").fill(String(group));
    await pick(dialog, "Teachers", [accounts.teacher.fullName]);
    await dialog.getByRole("button", { name: "Add cohort" }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole("searchbox", { name: "Search group number" }).fill(String(group));
    await expect(page.getByRole("button", { name: `Delete ${cohortName}` })).toBeVisible();
  });

  const students = [
    { fullName: `E2E Amina ${RUN}`, email: `e2e.amina.${RUN}@example.com`, password: "" },
    {
      fullName: `E2E Yacine ${RUN}`,
      email: `e2e.yacine.${RUN}@example.com`,
      password: "Chang3MeSoon",
    },
  ];

  await test.step("import the students from a CSV file", async () => {
    await openFromMenu(page, "Students");
    const csv = [
      "fullName,email,classId,groupNumber,password",
      ...students.map((s) => [s.fullName, s.email, cls.id, group, s.password].join(",")),
    ].join("\n");
    await page.getByLabel("Import CSV file").setInputFiles({
      name: "students.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csv),
    });
    // one has a password, the other is invited to choose theirs
    await expect(page.getByText("2 students imported, 1 invited by email")).toBeVisible();

    await page.getByRole("searchbox", { name: "Search student name" }).fill(RUN);
    for (const student of students) {
      const row = page.getByRole("row", { name: new RegExp(student.fullName) });
      await expect(row).toContainText(student.email);
      await expect(row.getByRole("cell", { name: String(group), exact: true })).toBeVisible();
    }
  });

  await test.step("remove the students and the cohort", async () => {
    for (const student of students) {
      await page.getByRole("button", { name: `Delete ${student.fullName}` }).click();
      await confirm(page);
      await expect(page.getByRole("button", { name: `Delete ${student.fullName}` })).toBeHidden();
    }
    await openFromMenu(page, "Cohorts");
    await page.getByRole("searchbox", { name: "Search group number" }).fill(String(group));
    await page.getByRole("button", { name: `Delete ${cohortName}` }).click();
    await confirm(page);
    await expect(page.getByRole("button", { name: `Delete ${cohortName}` })).toBeHidden();
  });
});
