const nodemailer = require("nodemailer");
const config = require("../config/index");

// Port 465 uses implicit TLS; other ports (587, 25, 1025 for local mail
// catchers) start in clear text and upgrade with STARTTLS when offered.
// Certificates are always verified.
const transporter = nodemailer.createTransport({
	host: config.email.host,
	port: config.email.port,
	secure: config.email.port === 465,
	// Local mail catchers (MailHog) need no authentication
	auth:
		config.email.user && config.email.password
			? { user: config.email.user, pass: config.email.password }
			: undefined,
});

/**
 * Sends an HTML email.
 * @param {{ email: string, subject: string, message: string, text?: string }} options
 */
const sendEmail = async (options) => {
	await transporter.sendMail({
		from: config.email.from,
		to: options.email,
		subject: options.subject,
		html: options.message,
		text: options.text,
	});
};

module.exports = sendEmail;
