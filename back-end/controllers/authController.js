const asyncHandler = require("express-async-handler");
const authService = require("../services/authService");
const { setAuthCookie, clearAuthCookie, COOKIE_NAME } = require("../utils/authCookie");

const GENERIC_RESET_MESSAGE =
	"If an account exists for this email, password reset instructions have been sent";
const GENERIC_VERIFY_MESSAGE =
	"If this account exists and is not verified yet, a new verification email has been sent";

/** Sets the session cookie and answers with the signed-in user. */
const sendSession = (res, { token, user, role }, message) =>
	setAuthCookie(res, token).status(200).json({ message, data: { user, role } });

/**
 * @desc    Sign in (any role). An unverified account gets a 202 and an email.
 * @route   POST /api/v1/auth/sign-in
 * @access  public
 */
const signIn = asyncHandler(async (req, res) => {
	const result = await authService.signIn(req.body.email, req.body.password);
	if (result.verificationRequired) {
		// no session yet, the user must confirm the email first
		res.status(202).json({
			message: "A verification email was sent, please check your inbox",
			data: { verificationRequired: true },
		});
		return;
	}
	sendSession(res, result.session, "Logged in successfully");
});

/**
 * @desc    Verify the email address from the emailed link, and sign in
 * @route   POST /api/v1/auth/verify-email
 * @access  public
 */
const verifyEmail = asyncHandler(async (req, res) => {
	const session = await authService.verifyEmail(req.body.userId, req.body.token);
	sendSession(res, session, "Your account is verified");
});

/**
 * @desc    Sign out (ends every session of the user)
 * @route   POST /api/v1/auth/sign-out
 * @access  public
 */
const signOut = asyncHandler(async (req, res) => {
	await authService.signOut(req.cookies[COOKIE_NAME]);
	clearAuthCookie(res).status(200).json({ message: "Logged out successfully" });
});

/**
 * @desc    Email a password reset link
 * @route   POST /api/v1/auth/forgot-password
 * @access  public
 */
const forgotPassword = asyncHandler(async (req, res) => {
	await authService.requestPasswordReset(req.body.email);
	// same answer whether or not the account exists
	res.status(200).json({ message: GENERIC_RESET_MESSAGE });
});

/**
 * @desc    Set a new password from a reset or invitation link
 * @route   POST /api/v1/auth/reset-password
 * @access  public
 */
const resetPassword = asyncHandler(async (req, res) => {
	await authService.resetPassword(req.body.token, req.body.newPassword);
	res.status(200).json({ message: "Password updated successfully" });
});

/**
 * @desc    Send the verification email again
 * @route   POST /api/v1/auth/resend-verification
 * @access  public
 */
const resendVerification = asyncHandler(async (req, res) => {
	await authService.resendVerification(req.body.email);
	res.status(200).json({ message: GENERIC_VERIFY_MESSAGE });
});

/**
 * @desc    The signed-in user
 * @route   GET /api/v1/auth/me
 * @access  signed in
 */
const getMe = (req, res) => {
	res.status(200).json({ data: { user: req.user, role: req.role } });
};

module.exports = {
	signIn,
	verifyEmail,
	signOut,
	forgotPassword,
	resetPassword,
	resendVerification,
	getMe,
};
