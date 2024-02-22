const path = require("path");
const ejs = require("ejs");
const config = require("../config/index");
const sendEmail = require("./sendEmail");
const ApiError = require("./ApiError");
const logger = require("./logger");

const EMAILS_DIR = path.join(__dirname, "..", "views", "emails");

/** Templates in views/emails: <name>.html.ejs and <name>.txt.ejs. */
const TEMPLATES = ["verify-email", "reset-password", "invitation", "notification"];

/** Branding shared by every email, from the configuration. */
const brand = () => ({
  appName: config.email.appName,
  appUrl: config.frontendUrl,
  logoUrl: config.email.logoUrl,
  supportEmail: config.email.supportEmail,
});

/** "30 minutes", "24 hours", "3 days": how long a link stays valid. */
const formatDuration = (minutes) => {
  const plural = (n, unit) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  if (minutes % (24 * 60) === 0 && minutes >= 48 * 60) return plural(minutes / (24 * 60), "day");
  if (minutes % 60 === 0) return plural(minutes / 60, "hour");
  return plural(minutes, "minute");
};

/** Renders both versions of a template with the branding added. */
const renderEmail = async (template, data) => {
  if (!TEMPLATES.includes(template)) throw new Error(`Unknown email template "${template}"`);
  const locals = { ...data, brand: brand() };
  const file = (kind) => path.join(EMAILS_DIR, `${template}.${kind}.ejs`);
  try {
    const [html, text] = await Promise.all([
      ejs.renderFile(file("html"), locals),
      ejs.renderFile(file("txt"), locals),
    ]);
    return { html, text };
  } catch (err) {
    throw new Error(`Email template "${template}" failed to render: ${err.message}`);
  }
};

/**
 * Renders an email template and sends it (HTML with a plain-text
 * alternative). Waits for delivery so the caller can report failures
 * instead of answering "sent" too early.
 * @param {{ to: string, subject: string, template: string, data: object }} email
 * @throws {ApiError} 502 when the email could not be sent
 */
const sendTemplateEmail = async ({ to, subject, template, data }) => {
  const { html, text } = await renderEmail(template, data);
  try {
    await sendEmail({ email: to, subject: `${subject} | ${config.email.appName}`, message: html, text });
  } catch (err) {
    // only the domain: addresses are personal data
    logger.error({ err, domain: String(to).split("@")[1] }, "Email could not be sent");
    throw new ApiError("The email could not be sent, please try again later", 502);
  }
};

module.exports = { sendTemplateEmail, renderEmail, formatDuration, TEMPLATES };
