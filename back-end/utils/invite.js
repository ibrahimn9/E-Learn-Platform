const path = require("path");
const crypto = require("crypto");
const ejs = require("ejs");
const config = require("../config");
const sendEmail = require("./sendEmail");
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

	const message = await ejs.renderFile(
		path.join(__dirname, "..", "views", "emailTemplate.ejs"),
		{
			user_fullName: fullName,
			confirm_link: `${config.frontendUrl}/reset-password?token=${token}`,
		}
	);
	await sendEmail({
		email,
		subject: "Your E-Learn account: choose a password",
		message,
	});
};

module.exports = { sendInvitation, unusablePassword, INVITE_TTL_HOURS };
