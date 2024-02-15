/**
 * Accounts and sessions: sign-in, email verification, password reset.
 * Knows nothing about HTTP; the controller turns results into responses
 * and cookies.
 */
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const VerificationToken = require("../models/verificationToken.model");
const ApiError = require("../utils/ApiError");
const createToken = require("../utils/createToken");
const toPublicUser = require("../utils/publicUser");
const { sendTemplateEmail, formatDuration } = require("../utils/mailer");
const { generateToken, hashToken, TOKEN_TTL_MINUTES } = require("../utils/tokens");
const { replaceToken, consumeToken } = require("../utils/tokenStore");
const withTransaction = require("../utils/transaction");
const config = require("../config/index");

const BCRYPT_ROUNDS = 12;
const INVALID_LINK = "This link is invalid or has expired";

/**
 * @typedef {object} Session
 * @property {string} token  signed JWT, for the session cookie
 * @property {object} user   public fields of the account
 * @property {string} role
 */

/**
 * Payload of a session token (utils/createToken.js).
 * @typedef {{ userId: number, role: string, tv: number }} SessionToken
 */

/** @returns {Promise<Session>} */
const openSession = async (userId) => {
	const user = await User.findById(userId);
	return {
		token: createToken([user.id, user.role, user.tokenVersion]),
		user: toPublicUser(user),
		role: user.role,
	};
};

/** Issues a fresh verification token and emails the link. */
const sendVerificationEmail = async (user) => {
	const { token, hash, expiresAt } = generateToken("verify");
	await replaceToken(user.id, "verify", hash, expiresAt);
	await sendTemplateEmail({
		to: user.email,
		subject: "Confirm your email address",
		template: "verify-email",
		data: {
			fullName: user.fullName,
			actionUrl: `${config.frontendUrl}/verify-email/${user.id}/${token}`,
			expiresIn: formatDuration(TOKEN_TTL_MINUTES.verify),
		},
	});
};

/**
 * Payload of a valid session token, or null.
 * @returns {SessionToken | null}
 */
const decodeSessionToken = (token) => {
	if (!token) return null;
	try {
		return /** @type {SessionToken} */ (/** @type {unknown} */ (jwt.verify(token, config.jwt.secret)));
	} catch (err) {
		return null;
	}
};

/**
 * Checks the credentials. A verified account gets a session; an
 * unverified one gets a verification email instead.
 * @returns {Promise<{ session?: Session, verificationRequired?: boolean }>}
 */
const signIn = async (email, password) => {
	const [[user]] = await User.findByEmail(email);
	if (!user || !(await bcrypt.compare(password, user.password))) {
		throw new ApiError("Invalid email or password", 400);
	}
	if (user.isVerified) {
		return { session: await openSession(user.id) };
	}
	// Unverified account: (re)send the verification link unless one is pending
	const [[activeToken]] = await VerificationToken.findActiveForUser(user.id, "verify");
	if (activeToken) {
		throw new ApiError("A verification email was already sent, please check your inbox", 400);
	}
	await sendVerificationEmail(user);
	return { verificationRequired: true };
};

/** Consumes an email verification link and opens a session. */
const verifyEmail = async (userId, token) => {
	const [[tokenRow]] = await VerificationToken.findValid(hashToken(token), "verify");
	if (!tokenRow || String(tokenRow.userId) !== String(userId)) {
		throw new ApiError(INVALID_LINK, 400);
	}
	const user = await User.findById(tokenRow.userId);
	if (!user) throw new ApiError(INVALID_LINK, 400);
	await withTransaction(async (conn) => {
		await consumeToken(tokenRow.id, conn);
		await User.setVerified(user.id, true, conn);
	});
	return openSession(user.id);
};

/**
 * The account behind a session token.
 * @param {string | undefined} token
 * @returns {Promise<{ user: import("../models/user.model").SessionUser, role: import("../models/user.model").Role }>}
 */
const authenticate = async (token) => {
	if (!token) {
		throw new ApiError("You are not logged in. Please log in to access this route", 401);
	}
	const decoded = decodeSessionToken(token);
	if (!decoded) {
		throw new ApiError("Invalid or expired session, please log in again", 401);
	}
	// a deleted user keeps a valid token
	const user = await User.findById(decoded.userId);
	if (!user) {
		throw new ApiError("The user that belongs to this token no longer exists", 401);
	}
	// sessions are revoked by raising the token version (sign-out, password reset)
	if ((decoded.tv || 0) !== (user.tokenVersion || 0)) {
		throw new ApiError("Your session has ended, please log in again", 401);
	}
	// the role comes from the account, never from the token
	return { user: toPublicUser(user), role: user.role };
};

/** Ends every session of the token's user. An invalid token is ignored. */
const signOut = async (token) => {
	const decoded = decodeSessionToken(token);
	if (decoded) await User.incrementTokenVersion(decoded.userId);
};

/**
 * Emails a password reset link. Does nothing for an unknown email, and
 * the caller answers the same way in both cases (no user enumeration).
 */
const requestPasswordReset = async (email) => {
	const [[user]] = await User.findByEmail(email);
	if (!user) return;
	// previous reset links become invalid
	const { token, hash, expiresAt } = generateToken("reset");
	await replaceToken(user.id, "reset", hash, expiresAt);
	await sendTemplateEmail({
		to: user.email,
		subject: "Reset your password",
		template: "reset-password",
		data: {
			fullName: user.fullName,
			actionUrl: `${config.frontendUrl}/reset-password?token=${token}`,
			expiresIn: formatDuration(TOKEN_TTL_MINUTES.reset),
		},
	});
};

/** Sets a new password from a reset or invitation link. */
const resetPassword = async (token, newPassword) => {
	const [[tokenRow]] = await VerificationToken.findValid(hashToken(token), "reset");
	const user = tokenRow && (await User.findById(tokenRow.userId));
	if (!user) throw new ApiError("Invalid or expired token", 400);
	const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
	await withTransaction(async (conn) => {
		// single use, even when two requests race with the same link
		await consumeToken(tokenRow.id, conn);
		await User.setPasswordHash(user.id, passwordHash, conn);
		// the user proved they own the email address
		await User.setVerified(user.id, true, conn);
		// a password change ends every existing session
		await User.incrementTokenVersion(user.id, conn);
	});
};

/** Sends a new verification email to an unverified account; silent otherwise. */
const resendVerification = async (email) => {
	const [[user]] = await User.findByEmail(email);
	if (user && !user.isVerified) await sendVerificationEmail(user);
};

module.exports = {
	signIn,
	verifyEmail,
	authenticate,
	signOut,
	requestPasswordReset,
	resetPassword,
	resendVerification,
};
