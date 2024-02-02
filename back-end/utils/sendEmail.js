const nodemailer = require("nodemailer")
const config = require("../config");

const sendEmail = async (options) => {
	// 1) create a transporter (the service that will send email like : "Gmail","mailGun","mailTrap","Send Grid")

	const transporter = nodemailer.createTransport({
		host: config.email.host,
		port: config.email.port, // if secure false port will be 587 , if true port will be 465
		secure: true, // true for 465, false for other ports
		auth: {
			user: config.email.user,
			pass: config.email.password,
		},
		tls: {
			rejectUnauthorized: false, // reject
		},
	});
	// 2) Define email Options (like : from, to, subject,email content)
	const emailOptions = {
		from: `E-LEARN APP < ${config.email.from} >`,
		to: options.email,
		subject: options.subject,
		html: options.message,
	};
	// 3) send email
	await transporter.sendMail(emailOptions);
};

module.exports = sendEmail;