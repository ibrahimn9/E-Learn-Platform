jest.mock("../../utils/sendEmail", () => jest.fn().mockResolvedValue());

const sendEmail = require("../../utils/sendEmail");
const { sendTemplateEmail, renderEmail, formatDuration, TEMPLATES } = require("../../utils/mailer");

describe("formatDuration", () => {
  test.each([
    [30, "30 minutes"],
    [1, "1 minute"],
    [60, "1 hour"],
    [24 * 60, "24 hours"],
    [72 * 60, "3 days"],
  ])("%i minutes read as %s", (minutes, text) => {
    expect(formatDuration(minutes)).toBe(text);
  });
});

describe("email templates", () => {
  const data = {
    fullName: "Ada <Lovelace>",
    role: "teacher",
    actionUrl: "https://app.example/reset-password?token=abc",
    expiresIn: "30 minutes",
  };

  test.each(TEMPLATES)("%s renders HTML and text with the link", async (template) => {
    const { html, text } = await renderEmail(template, data);
    expect(html).toContain(data.actionUrl);
    expect(text).toContain(data.actionUrl);
    expect(text).toContain("30 minutes");
    // names are escaped in the HTML version
    expect(html).toContain("Ada &lt;Lovelace&gt;");
    expect(html).not.toMatch(/localhost:3000|esi-sba\.dz/);
  });

  test("verify and reset emails say different things", async () => {
    const verify = await renderEmail("verify-email", data);
    const reset = await renderEmail("reset-password", data);
    expect(verify.text).toMatch(/activate your account/);
    expect(reset.text).toMatch(/reset the password/);
  });

  test("an unknown template is refused", async () => {
    await expect(renderEmail("nope", data)).rejects.toThrow(/Unknown email template/);
  });

  test("the subject carries the app name and both versions are sent", async () => {
    await sendTemplateEmail({ to: "ada@example.com", subject: "Reset your password", template: "reset-password", data });
    const sent = jest.mocked(sendEmail).mock.calls.at(-1)[0];
    expect(sent.subject).toBe("Reset your password | E-Learn");
    expect(sent.message).toContain("<html");
    expect(sent.text).toContain(data.actionUrl);
  });
});
