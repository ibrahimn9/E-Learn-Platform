const crypto = require("crypto");
const config = require("../config/index");
const { sendTemplateEmail, formatDuration } = require("./mailer");
const { replaceToken } = require("./tokenStore");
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
	await replaceToken(id, role, "reset", hash, expiresAt);

	await sendTemplateEmail({
		to: email,
		subject: "Your account is ready",
		template: "invitation",
		data: {
			fullName,
			role,
			actionUrl: `${config.frontendUrl}/reset-password?token=${token}`,
			expiresIn: formatDuration(INVITE_TTL_HOURS * 60),
		},
	});
};

module.exports = { sendInvitation, unusablePassword, INVITE_TTL_HOURS };
