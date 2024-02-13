const path = require("path");
const ejs = require("ejs");
const sendEmail = require("./sendEmail");
const ApiError = require("./ApiError");
const logger = require("./logger");

const VIEWS_DIR = path.join(__dirname, "..", "views");

/**
 * Renders an EJS email template and sends it. Waits for delivery so the
 * caller can report failures instead of answering "sent" too early.
 * @throws {ApiError} 502 when the email could not be sent
 */
const sendTemplateEmail = async ({ to, subject, template, data }) => {
	let html;
	try {
		html = await ejs.renderFile(path.join(VIEWS_DIR, `${template}.ejs`), data);
	} catch (err) {
		throw new Error(`Email template "${template}" failed to render: ${err.message}`);
	}
	try {
		await sendEmail({ email: to, subject, message: html });
	} catch (err) {
		// only the domain: addresses are personal data
		logger.error({ err, domain: String(to).split("@")[1] }, "Email could not be sent");
		throw new ApiError("The email could not be sent, please try again later", 502);
	}
};

module.exports = { sendTemplateEmail };
