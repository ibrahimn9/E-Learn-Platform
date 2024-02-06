const crypto = require("crypto");
const config = require("../config");
const { sendTemplateEmail } = require("./mailer");
const VerificationToken = require("../model/verificationToken.model");
const { generateToken } = require("./tokens");

/** Lifetime of an invitation link, in hours. */
const INVITE_TTL_HOURS = 72;

/** Random password nobody knows, used until the user sets their own. */
const unusablePassword = () => crypto.randomBytes(32).toString("hex");

/**
 * Emails a "set your password" link to a newly created account.
 * The link uses the password-reset flow with a longer lifetime; setting
 * the password also verifies the email address.
 */
const sendInvitation = async ({ id, fullName, email }, role) => {
	const { token, hash } = generateToken("reset");
	const expiresAt = new Date(Date.now() + INVITE_TTL_HOURS * 60 * 60 * 1000);
	await VerificationToken.deleteAll(id, role, "reset");
	await new VerificationToken(id, hash, role, "reset", expiresAt).save();

	await sendTemplateEmail({
		to: email,
		subject: "Your E-Learn account: choose a password",
		template: "emailTemplate",
		data: {
			user_fullName: fullName,
			confirm_link: `${config.frontendUrl}/reset-password?token=${token}`,
		},
	});
};

module.exports = { sendInvitation, unusablePassword, INVITE_TTL_HOURS };
