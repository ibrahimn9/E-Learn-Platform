const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const asyncHandler = require("express-async-handler");
const Student = require("../models/student.model.js");
const Teacher = require("../models/teacher.model.js");
const Admin = require("../models/admin.model.js");
const VerificationToken = require("../models/verificationToken.model.js");
const ApiError = require("../utils/ApiError.js");
const createToken = require("../utils/createToken.js");
const toPublicUser = require("../utils/publicUser.js");
const { setAuthCookie, clearAuthCookie, COOKIE_NAME } = require("../utils/authCookie.js");
const { sendTemplateEmail, formatDuration } = require("../utils/mailer.js");
const { generateToken, hashToken, TOKEN_TTL_MINUTES } = require("../utils/tokens.js");
const { replaceToken, consumeToken } = require("../utils/tokenStore.js");
const withTransaction = require("../utils/transaction.js");
const config = require("../config/index");

const GENERIC_RESET_MESSAGE =
	"If an account exists for this email, password reset instructions have been sent";
const GENERIC_VERIFY_MESSAGE =
	"If this account exists and is not verified yet, a new verification email has been sent";

/** Model of each role. Users live in one table per role. */
const userModels = { student: Student, teacher: Teacher, admin: Admin };

/**
 * Finds a user by email across the three user tables.
 * @returns {Promise<{ user: object, role: string } | null>} the row includes the password hash
 */
const findUserByEmail = async (email) => {
	for (const [role, Model] of Object.entries(userModels)) {
		const [[user]] = await Model.findByEmail(email);
		if (user) return { user, role };
	}
	return null;
};

/** Loads a user row by role and id, or undefined when it does not exist. */
const findUserByRole = async (role, id) => {
	const Model = userModels[role];
	if (!Model) return undefined;
	const [[row]] = await Model.findById(id);
	return row;
};

/** Verifies a JWT and returns its payload, or null when invalid/expired. */
const decodeToken = (token) => {
	try {
		return jwt.verify(token, config.jwt.secret);
	} catch (err) {
		return null;
	}
};

/** Opens a session: sets the cookie and returns the public user. */
const startSession = (res, user, role, message) => {
	const token = createToken([user.id, role, user.tokenVersion]);
	setAuthCookie(res, token)
		.status(200)
		.json({ message, data: { user: toPublicUser(user), role } });
};

/** Issues a fresh verification token and emails the link. */
const sendVerificationEmail = async (user, role) => {
	const { token, hash, expiresAt } = generateToken("verify");
	await replaceToken(user.id, role, "verify", hash, expiresAt);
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

/**-----------------------------------------------
 * @desc    Sign in (admin, teacher or student)
 * @route   /api/v1/auth/signIn
 * @method  POST
 * @access  public
------------------------------------------------*/
const signInController = asyncHandler(async (req, res, next) => {
	const { email, password } = req.body;
	const found = await findUserByEmail(email);
	if (!found || !(await bcrypt.compare(password, found.user.password))) {
		return next(new ApiError("Invalid email or password", 400));
	}
	const { user, role } = found;

	if (user.isVerified) {
		return startSession(res, user, role, "Logged in successfully");
	}

	// Unverified account: (re)send the verification link unless one is pending
	const [[activeToken]] = await VerificationToken.findActiveForUser(user.id, role, "verify");
	if (activeToken) {
		return next(
			new ApiError("A verification email was already sent, please check your inbox", 400)
		);
	}
	await sendVerificationEmail(user, role);
	// 202: no session yet, the user must confirm the email first
	res.status(202).json({
		message: "A verification email was sent, please check your inbox",
		data: { verificationRequired: true },
	});
});

/**-----------------------------------------------
 * @desc    Verify a user account from the emailed link
 * @route   /api/v1/auth/:userId/verify/:token
 * @method  GET
 * @access  public
 ------------------------------------------------*/
const verifyUserAccountCtrl = asyncHandler(async (req, res, next) => {
	const [[tokenRow]] = await VerificationToken.findValid(hashToken(req.body.token), "verify");
	if (!tokenRow || String(tokenRow.idUser) !== String(req.body.userId)) {
		return next(new ApiError("This link is invalid or has expired", 400));
	}
	const { role } = tokenRow;
	const user = await findUserByRole(role, tokenRow.idUser);
	if (!user) {
		return next(new ApiError("This link is invalid or has expired", 400));
	}
	await withTransaction(async (conn) => {
		await consumeToken(tokenRow.id, conn);
		await userModels[role].updateUserVerified(true, user.id, conn);
	});
	user.isVerified = true;
	startSession(res, user, role, "Your account is verified");
});

/** Authentication middleware: loads the user of the session cookie. */
const protect = asyncHandler(async (req, res, next) => {
	// 1) the session cookie must be present
	const token = req.cookies[COOKIE_NAME];
	if (!token) {
		return next(
			new ApiError("You are not logged in. Please log in to access this route", 401)
		);
	}
	// 2) signature and expiry must be valid
	const decoded = decodeToken(token);
	if (!decoded) {
		return next(new ApiError("Invalid or expired session, please log in again", 401));
	}
	// 3) the user must still exist (a deleted user keeps a valid token)
	const user = await findUserByRole(decoded.role, decoded.userId);
	if (!user) {
		return next(new ApiError("The user that belongs to this token no longer exists", 401));
	}
	// 4) the session must not have been revoked (logout / password reset)
	if ((decoded.tv || 0) !== (user.tokenVersion || 0)) {
		return next(new ApiError("Your session has ended, please log in again", 401));
	}
	req.role = decoded.role;
	req.user = toPublicUser(user);
	next();
});

/** Authorization middleware: only lets the given roles through. */
const allowedTo =
	(...roles) =>
	(req, res, next) => {
		if (!roles.includes(req.role)) {
			return next(new ApiError("You are not allowed to access this route", 403));
		}
		next();
	};

/**-----------------------------------------------
 * @desc    Sign out (revokes every session of the user)
 * @route   /api/v1/auth/logOut
 * @method  POST
 * @access  public
 ------------------------------------------------*/
const logoutController = asyncHandler(async (req, res) => {
	const decoded = decodeToken(req.cookies[COOKIE_NAME]);
	if (decoded && userModels[decoded.role]) {
		await userModels[decoded.role].incrementTokenVersion(decoded.userId);
	}
	clearAuthCookie(res);
	res.status(200).json({ message: "Logged out successfully" });
});

/**-----------------------------------------------
 * @desc    Send a password reset link
 * @route   /api/v1/auth/forgot-password
 * @method  POST
 * @access  public
 ------------------------------------------------*/
const forgotPasswordController = asyncHandler(async (req, res) => {
	const found = await findUserByEmail(req.body.email);
	// Same answer whether or not the account exists (no user enumeration)
	if (!found) {
		return res.status(200).json({ message: GENERIC_RESET_MESSAGE });
	}
	const { user, role } = found;

	// Previous reset links become invalid
	const { token, hash, expiresAt } = generateToken("reset");
	await replaceToken(user.id, role, "reset", hash, expiresAt);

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
	res.status(200).json({ message: GENERIC_RESET_MESSAGE });
});

/**-----------------------------------------------
 * @desc    Set a new password from a reset / invitation link
 * @route   /api/v1/auth/reset-password/:token
 * @method  POST
 * @access  public
 ------------------------------------------------*/
const resetPasswordController = asyncHandler(async (req, res, next) => {
	const [[tokenRow]] = await VerificationToken.findValid(hashToken(req.body.token), "reset");
	if (!tokenRow) {
		return next(new ApiError("Invalid or expired token", 400));
	}
	const { role } = tokenRow;
	const user = await findUserByRole(role, tokenRow.idUser);
	if (!user) {
		return next(new ApiError("Invalid or expired token", 400));
	}
	const Model = userModels[role];
	const passwordHash = await bcrypt.hash(req.body.newPassword, 12);
	await withTransaction(async (conn) => {
		// The token is single-use, even when two requests race with it
		await consumeToken(tokenRow.id, conn);
		await Model.updatePassword(passwordHash, user.id, conn);
		// The user proved they own the email address
		await Model.updateUserVerified(true, user.id, conn);
		// Log out every existing session after a password change
		await Model.incrementTokenVersion(user.id, conn);
	});

	res.status(200).json({ message: "Password updated successfully" });
});

/**-----------------------------------------------
 * @desc    Resend the verification email
 * @route   /api/v1/auth/resend-Email
 * @method  POST
 * @access  public
 ------------------------------------------------*/
const resendEmail = asyncHandler(async (req, res) => {
	const found = await findUserByEmail(req.body.email);
	// Same answer whether or not the account exists (no user enumeration)
	if (found && !found.user.isVerified) {
		await sendVerificationEmail(found.user, found.role);
	}
	res.status(200).json({ message: GENERIC_VERIFY_MESSAGE });
});

/**-----------------------------------------------
 * @desc    Current authenticated user
 * @route   /api/v1/auth/me
 * @method  GET
 * @access  authenticated
 ------------------------------------------------*/
const getMe = (req, res) => {
	res.status(200).json({ data: { user: req.user, role: req.role } });
};

module.exports = {
	signInController,
	verifyUserAccountCtrl,
	logoutController,
	forgotPasswordController,
	resetPasswordController,
	resendEmail,
	allowedTo,
	protect,
	getMe,
};
