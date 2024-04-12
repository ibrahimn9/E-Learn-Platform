// node shoot.mjs <role> <name>=<path>[@action] ...   (run from e2e/ for @playwright/test)
// Screenshots of the screenshot stack, with the browser clock at FAKE_NOW.
import { chromium } from "@playwright/test";

const BASE = "http://localhost:5174";
const OUT = process.env.OUT || "/tmp/claude-1000/s/495159948526/scratchpad/shots/out";
const FAKE_NOW = process.env.FAKE_NOW || "2024-04-16T09:30:00Z";
const LANG = process.env.LANG_UI || "en";
const THEME = process.env.THEME || "light";
const [role, ...shots] = process.argv.slice(2);
const ACCOUNTS = {
  admin: ["admin@elearn.local", "Admin12345"],
  teacher: ["teacher@elearn.local", "Teacher12345"],
  student: ["student@elearn.local", "Student12345"],
};

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: Number(process.env.W || 1440), height: Number(process.env.H || 900) },
  deviceScaleFactor: 1,
  locale: "en-GB",
  timezoneId: "Africa/Algiers",
});
await context.addInitScript(
  ({ fakeNow, lang, theme }) => {
    const RealDate = Date;
    const offset = RealDate.parse(fakeNow) - RealDate.now();
    class FakeDate extends RealDate {
      constructor(...args) {
        if (args.length === 0) super(RealDate.now() + offset);
        else super(...args);
      }
      static now() {
        return RealDate.now() + offset;
      }
    }
    window.Date = FakeDate;
    localStorage.setItem("elearn-language", lang);
    localStorage.setItem("elearn-theme", theme);
  },
  { fakeNow: FAKE_NOW, lang: LANG, theme: THEME }
);
const page = await context.newPage();

if (role !== "none") {
  const [email, password] = ACCOUNTS[role];
  await page.goto(`${BASE}/auth`);
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('form button[type="submit"]').first().click();
  await page.waitForURL((url) => !url.pathname.startsWith("/auth"), { timeout: 15000 });
}

for (const shot of shots) {
  const name = shot.slice(0, shot.indexOf("="));
  const rest = shot.slice(shot.indexOf("=") + 1);
  const [url, action] = rest.split("@");
  await page.goto(BASE + url);
  await page.waitForLoadState("networkidle");
  if (action) {
    for (const step of action.split("|")) {
      if (step.startsWith("click:"))
        await page.getByText(step.slice(6), { exact: true }).first().click();
      else if (step.startsWith("role:")) {
        const [r, n] = step.slice(5).split("~");
        await page.getByRole(r, { name: n }).first().click();
      } else if (step.startsWith("type:")) await page.keyboard.type(step.slice(5));
      else if (step.startsWith("scroll:")) await page.mouse.wheel(0, Number(step.slice(7)));
      else if (step.startsWith("wait:")) await page.waitForTimeout(Number(step.slice(5)));
      await page.waitForTimeout(400);
    }
  }
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: process.env.FULL === "1" });
  console.log(name);
}
await browser.close();
