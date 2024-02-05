const path = require("path");
const ejs = require("ejs");
const bcrypt = require("bcrypt");
const asyncHandler = require("express-async-handler");
const Student = require("../model/student.model.js");
const Teacher = require("../model/teacher.model.js");
const Admin = require("../model/admin.model.js");
const VerificationToken = require("../model/verificationToken.model.js");
const ApiError = require("../utils/ApiError.js");
const createToken = require("../utils/createToken.js");
const { setAuthCookie, clearAuthCookie, COOKIE_NAME } = require("../utils/authCookie.js");
const sendEmail = require("../utils/sendEmail.js");
const jwt = require("jsonwebtoken");
const toPublicUser = require("../utils/publicUser.js");
const { generateToken, hashToken } = require("../utils/tokens.js");
const config = require("../config");

const { allowedNodeEnvironmentFlags } = require("process");

const GENERIC_RESET_MESSAGE =
	"If an account exists for this email, password reset instructions have been sent";
const GENERIC_VERIFY_MESSAGE =
	"If this account exists and is not verified yet, a new verification email has been sent";

function capitalizeUserName(string) {
	return string?.charAt(0).toUpperCase() + string.slice(1);
}

/**-----------------------------------------------
 * @desc    Sign In New User
 * @route   /api/v1/auth/signIn
 * @method  POST
 * @access  public
------------------------------------------------*/

const signInController = asyncHandler(async (req, res, next) => {
	// 1.Check If user Exist (if it's (admin , teacher , student)  ) / Error if not Based On{Email / Password}
	const { email, password } = req.body;
	// Search for the user in every single table (Student , Teacher , Admin)
	let role;
	let userData; // Variable to hold user data
	// Search for student
	const [[student]] = await Student.findByEmail(email);
	if (student) {
		userData = student;
		role = "student";
	} else {
		// Search for teacher
		const [[teacher]] = await Teacher.findByEmail(email);
		if (teacher) {
			userData = teacher;
			role = "teacher";
		} else {
			// Search for admin
			const [[admin]] = await Admin.findByEmail(email);
			if (admin) {
				userData = admin;
				role = "admin";
			}
		}
	}
	// Compare The password With The hashed Password In Database
	if (!userData || !(await bcrypt.compare(password, userData.password))) {
		return next(new ApiError("Invalid email or password", 400));
	}
	//  2.Check if The user have signIn in our platform {isVerified}
	if (userData.isVerified) {
		// 3.generate token
		const token = createToken([userData.id, role, userData.tokenVersion]);
		setAuthCookie(res, token)
			.status(200)
			.json({
				message: "Logged in successfully",
				userData: toPublicUser(userData),
				role,
			});
	} else {
		// Check if Email Was Sent Before
		const [[activeToken]] = await VerificationToken.findActiveForUser(
			userData.id,
			role,
			"verify"
		);
		if (!activeToken) {
			// Expired tokens are removed before a new one is issued
			await VerificationToken.deleteAll(userData.id, role, "verify");
			const { token, hash, expiresAt } = generateToken("verify");
			const verificationToken = new VerificationToken(
				userData.id,
				hash,
				role,
				"verify",
				expiresAt
			);
			await verificationToken.save();
			// 5.Send Link To User Email That will verify him
			let emailTemplate;
			ejs
				.renderFile(path.join(__dirname, "../views/emailTemplate.ejs"), {
					user_fullName: userData.fullName,
					confirm_link: `${config.apiUrl}/api/v1/auth/${userData.id}/verify/${token}`,
					logoImage: "/img/photo_2024-03-08_18-31-04.jpg",
				})
				.then(async (result) => {
					emailTemplate = result;
					try {
						await sendEmail({
							email: userData.email,
							subject: "Verification Link to E-Learn Platform",
							message: emailTemplate,
						});
					} catch (err) {
						return next(
							new ApiError(
								"There is an error in the Sending Email . Please try again",
								500
							)
						);
					}
				})
				.catch((err) => {
					return next(
						new ApiError(
							"Email Was Not Sent , Error While Rendering the Ejs file ",
							400
						)
					);
				});
			res.status(200).json({ message: `Email Verification Was sent To user` });
		} else {
			return next(new ApiError("Email Already Sent", 400));
		}
	}
});

/**-----------------------------------------------
 * @desc    Verify User Account
 * @route   /api/v1/auth/:userId/verify/:token
 * @method  GET
 * @access  public
 ------------------------------------------------*/
const verifyUserAccountCtrl = asyncHandler(async (req, res, next) => {
	const [[rows]] = await VerificationToken.findValid(
		hashToken(req.params.token),
		"verify"
	);
	if (!rows || String(rows.idUser) !== String(req.params.userId)) {
		return next(new ApiError("Invalid Link Or Have Been Expired", 400));
	}
	let user;
	const role = rows.role;

	if (role === "student") {
		// Searching in the students table
		user = await Student.findById(req.params.userId);
		await Student.updateUserVerified(true, req.params.userId);
	} else if (role === "teacher") {
		// Searching in the teachers table
		user = await Teacher.findById(req.params.userId);
		await Teacher.updateUserVerified(true, req.params.userId);
	} else {
		// Searching in the admins table
		user = await Admin.findById(req.params.userId);
		await Admin.updateUserVerified(true, req.params.userId);
	}
	if (!user) {
		return next(new ApiError("Invalid Link", 401));
	}
	const [[userData]] = user;
	await VerificationToken.deleteById(rows.id);
	userData.isVerified = true;
	const { email, password } = userData;
	// 3.generate token
	const token = createToken([userData.id, role, userData.tokenVersion]);
	setAuthCookie(res, token)
		.status(200)
		.json({ message: "Your account verified", userData: toPublicUser(userData), role });
});

// Authorization

const userModels = { student: Student, teacher: Teacher, admin: Admin };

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

const protect = asyncHandler(async (req, res, next) => {
	// 1) check if token exist
	const token = req.cookies[COOKIE_NAME];
	if (!token) {
		return next(
			new ApiError("You are not logged in. Please log in to access this route", 401)
		);
	}

	// 2) verify the token signature and expiry
	const decoded = decodeToken(token);
	if (!decoded) {
		return next(new ApiError("Invalid or expired session, please log in again", 401));
	}

	// 3) make sure the user still exists (a deleted user keeps a valid token)
	const user = await findUserByRole(decoded.role, decoded.userId);
	if (!user) {
		return next(
			new ApiError("The user that belongs to this token no longer exists", 401)
		);
	}
	// 4) the session must not have been revoked (logout / password reset)
	if ((decoded.tv || 0) !== (user.tokenVersion || 0)) {
		return next(new ApiError("Your session has ended, please log in again", 401));
	}
	req.role = decoded.role;
	req.user = toPublicUser(user);
	next();
});

const allowedTo = (...roles) =>
	// 1) access roles ;
	// 2) access user register ;
	asyncHandler(async (req, res, next) => {
		if (!roles.includes(req.role)) {
			return next(
				new ApiError("You are not allowed to access this route ", 403)
			);
		}
		next();
	});

/**-----------------------------------------------
 * @desc    Sign out User
 * @route   /api/auth/logOut
 * @method  POST
 * @access  public
 ------------------------------------------------*/

const logoutController = asyncHandler(async (req, res, next) => {
	// Revoke the session server-side so a copied token stops working
	const decoded = decodeToken(req.cookies[COOKIE_NAME]);
	if (decoded && userModels[decoded.role]) {
		await userModels[decoded.role].incrementTokenVersion(decoded.userId);
	}
	// Clear the access token cookie
	clearAuthCookie(res);

	res.status(200).json({ message: "Logged out successfully" });
});

/**-----------------------------------------------
 * @desc    forget password for user
 * @route   /api/auth/forgot-password
 * @method  POST
 * @access  public
 ------------------------------------------------*/

const forgotPasswordController = asyncHandler(async (req, res, next) => {
	// 1. Validate user input
	const { email } = req.body;
	if (!email) {
		return next(new ApiError("Email is required", 400));
	}

	// 3. Update user record with reset token
	let role;
	let userData;

	// Determine the type of user based on email domain or other criteria
	const [[student]] = await Student.findByEmail(email);
	if (student) {
		userData = student;
		role = "student";
	} else {
		// Search for teacher
		const [[teacher]] = await Teacher.findByEmail(email);
		if (teacher) {
			userData = teacher;
			role = "teacher";
		} else {
			// Search for admin
			const [[admin]] = await Admin.findByEmail(email);
			if (admin) {
				userData = admin;
				role = "admin";
			}
		}
	}

	// Same answer whether or not the account exists (no user enumeration)
	if (!userData) {
		return res.status(200).json({ message: GENERIC_RESET_MESSAGE });
	}

	// 2. Generate a reset token (previous reset tokens become invalid)
	const { token, hash, expiresAt } = generateToken("reset");
	try {
		await VerificationToken.deleteAll(userData.id, role, "reset");
		const verificationToken = new VerificationToken(
			userData.id,
			hash,
			role,
			"reset",
			expiresAt
		);
		await verificationToken.save();
	} catch (error) {
		return next(new ApiError("Failed to update reset token", 500));
	}

	// 4. Send reset instructions
	const resetLink = `${config.frontendUrl}/reset-password?token=${token}`;

	try {
		let emailTemplate;
		ejs
			.renderFile(path.join(__dirname, "../views/emailTemplate.ejs"), {
				user_fullName: userData.fullName,
				confirm_link: resetLink,
				logoImage: "/img/photo_2024-03-08_18-31-04.jpg",
			})
			.then(async (result) => {
				emailTemplate = result;
				try {
					await sendEmail({
						email: userData.email,
						subject: "forgot-password Link to E-Learn Platform",
						message: emailTemplate,
					});
				} catch (err) {
					return next(
						new ApiError(
							"There is an error in the Sending Email . Please try again",
							500
						)
					);
				}
			})
			.catch((err) => {
				return next(
					new ApiError(
						"Email Was Not Sent , Error While Rendering the Ejs file "
					),
					401
				);
			});
	} catch (error) {
		return next(new ApiError("Failed to send reset instructions", 500));
	}

	res.status(200).json({ message: GENERIC_RESET_MESSAGE });
});

/**-----------------------------------------------
 * @desc    reset password for user
 * @route   /api/auth/reset-password/:token
 * @method  POST
 * @access  public
 ------------------------------------------------*/

const resetPasswordController = asyncHandler(async (req, res, next) => {
	const { newPassword } = req.body;
	const { token } = req.params;
	const [rows] = await VerificationToken.findValid(hashToken(token), "reset");

	// 1. Validate token and new password
	if (!rows[0]) {
		return next(new ApiError("Invalid or expired token", 400));
	}
	// 2. Verify token and update password
	let user;
	let data;
	let role = rows[0].role;

	// Find user by reset token
	if (role === "student") {
		user = await Student.findById(rows[0].idUser);
		data = user[0][0];
	} else if (role === "teacher") {
		user = await Teacher.findById(rows[0].idUser);
		data = user[0][0];
	} else if (role === "admin") {
		user = await Admin.findById(rows[0].idUser);
		data = user[0][0];
	}
	if (!data) {
		return next(new ApiError("Invalid or expired token", 400));
	}
	const hashedPw = await bcrypt.hash(newPassword, 12);
	// Update password based on user type
	if (role === "student") {
		await Student.updatePassword(hashedPw, data.id);
	} else if (role === "teacher") {
		await Teacher.updatePassword(hashedPw, data.id);
	} else if (role === "admin") {
		await Admin.updatePassword(hashedPw, data.id);
	}
	// The user proved they own the email address
	await userModels[role].updateUserVerified(true, data.id);
	// Log out every existing session after a password change
	await userModels[role].incrementTokenVersion(data.id);
	await VerificationToken.deleteById(rows[0].id);

	res.status(200).json({ message: "Password updated successfully" });
});

const resendEmail = asyncHandler(async (req, res, next) => {
	const { email } = req.body;
	// Search for the user in every single table (Student , Teacher , Admin)
	let role;
	let userData; // Variable to hold user data
	// Search for student
	const [[student]] = await Student.findByEmail(email);
	if (student) {
		userData = student;
		role = "student";
	} else {
		// Search for teacher
		const [[teacher]] = await Teacher.findByEmail(email);
		if (teacher) {
			userData = teacher;
			role = "teacher";
		} else {
			// Search for admin
			const [[admin]] = await Admin.findByEmail(email);
			if (admin) {
				userData = admin;
				role = "admin";
			}
		}
	}
	// Compare The password With The hashed Password In Database
	// Same answer whether or not the account exists (no user enumeration)
	if (!userData || userData.isVerified) {
		return res.status(200).json({ message: GENERIC_VERIFY_MESSAGE });
	}
	// Clear The Verification Token That was Sent
	await VerificationToken.deleteAll(userData.id, role, "verify");

	// 3.create new verification token
	const { token, hash, expiresAt } = generateToken("verify");
	const verificationToken = new VerificationToken(
		userData.id,
		hash,
		role,
		"verify",
		expiresAt
	);
	await verificationToken.save();
	// 4.Send Link To User Email That will verify him
	let emailTemplate;
	ejs
		.renderFile(path.join(__dirname, "../views/emailTemplate.ejs"), {
			user_fullName: userData.fullName,
			confirm_link: `${config.apiUrl}/api/v1/auth/${userData.id}/verify/${token}`,
			logoImage: "/img/photo_2024-03-08_18-31-04.jpg",
		})
		.then(async (result) => {
			emailTemplate = result;
			try {
				await sendEmail({
					email: userData.email,
					subject: "Verification Link to E-Learn Platform",
					message: emailTemplate,
				});
			} catch (err) {
				return next(
					new ApiError(
						"There is an error in the Sending Email . Please try again",
						500
					)
				);
			}
		})
		.catch((err) => {
			return next(
				new ApiError(
					"Email Was Not Sent , Error While Rendering the Ejs file "
				),
				401
			);
		});
	res.status(200).json({ message: GENERIC_VERIFY_MESSAGE });
});

/**-----------------------------------------------
 * @desc    Current authenticated user
 * @route   /api/v1/auth/me
 * @method  GET
 * @access  authenticated
 ------------------------------------------------*/
const getMe = (req, res) => {
	res.status(200).json({ userData: req.user, role: req.role });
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
