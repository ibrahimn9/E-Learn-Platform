const express = require("express");
const {
  signIn,
  verifyEmail,
  signOut,
  forgotPassword,
  resetPassword,
  resendVerification,
  getMe,
} = require("../controllers/authController");
const { protect } = require("../middlewares/auth");
const { avatarUpload } = require("../middlewares/multer");
const {
  updateMe,
  changePassword,
  uploadAvatar,
  deleteAvatar,
} = require("../controllers/profileController");
const {
  signInValidator,
  emailValidator,
  verifyEmailValidator,
  resetPasswordValidator,
  updateMeValidator,
  changePasswordValidator,
} = require("../validators/authValidator");
const { loginLimiter, emailLimiter } = require("../middlewares/rateLimit");

// /api/v1/auth
const router = express.Router();

router.post("/sign-in", loginLimiter, signInValidator, signIn);
router.post("/sign-out", signOut);
router.route("/me").get(protect, getMe).patch(protect, updateMeValidator, updateMe);
router
  .route("/me/avatar")
  .put(protect, avatarUpload.single("avatar"), uploadAvatar)
  .delete(protect, deleteAvatar);
// the current password is checked: limited like sign-in against guessing
router.put("/password", loginLimiter, protect, changePasswordValidator, changePassword);

// One-time tokens travel in the body, never in a URL that ends up in logs
router.post("/verify-email", emailLimiter, verifyEmailValidator, verifyEmail);
router.post("/resend-verification", emailLimiter, emailValidator, resendVerification);
router.post("/forgot-password", emailLimiter, emailValidator, forgotPassword);
router.post("/reset-password", emailLimiter, resetPasswordValidator, resetPassword);

/**
 * @openapi
 * tags:
 *   - name: Auth
 *     description: Sessions, the signed-in account and one-time email links
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       properties:
 *         id: { type: integer, example: 2 }
 *         fullName: { type: string, example: Demo Teacher }
 *         email: { type: string, format: email, example: teacher@elearn.local }
 *         avatar: { type: string, nullable: true, description: Path of the profile picture }
 *         emailNotifications: { type: integer, enum: [0, 1] }
 *         role: { type: string, enum: [admin, teacher, student] }
 *         isVerified: { type: integer, enum: [0, 1] }
 *     Session:
 *       type: object
 *       properties:
 *         message: { type: string }
 *         data:
 *           type: object
 *           properties:
 *             user: { $ref: "#/components/schemas/User" }
 *             role: { type: string, enum: [admin, teacher, student] }
 *     Message:
 *       type: object
 *       properties:
 *         message: { type: string }
 *
 * /auth/sign-in:
 *   post:
 *     tags: [Auth]
 *     summary: Sign in
 *     description: >
 *       Sets the session cookie. An account whose email is not confirmed yet
 *       gets a 202 and a new verification email instead. Limited to a few
 *       attempts per address and IP.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, format: password }
 *     responses:
 *       200:
 *         description: Signed in; the cookie is set
 *         content: { application/json: { schema: { $ref: "#/components/schemas/Session" } } }
 *       202: { description: The email must be confirmed first; a link was sent }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       429: { description: Too many attempts }
 *
 * /auth/sign-out:
 *   post:
 *     tags: [Auth]
 *     summary: Sign out
 *     description: Ends every session of the account and clears the cookie.
 *     security: []
 *     responses:
 *       200: { description: Signed out }
 *
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: The signed-in account
 *     responses:
 *       200:
 *         description: The account and its role
 *         content: { application/json: { schema: { $ref: "#/components/schemas/Session" } } }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *   patch:
 *     tags: [Auth]
 *     summary: Change the name or the email notifications
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             minProperties: 1
 *             properties:
 *               fullName: { type: string, maxLength: 255 }
 *               emailNotifications: { type: boolean }
 *     responses:
 *       200:
 *         description: The updated account
 *         content: { application/json: { schema: { $ref: "#/components/schemas/Session" } } }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *
 * /auth/me/avatar:
 *   put:
 *     tags: [Auth]
 *     summary: Upload a profile picture
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [avatar]
 *             properties:
 *               avatar: { type: string, format: binary, description: "JPEG, PNG or WebP, up to 2 MB" }
 *     responses:
 *       200:
 *         description: The account with its new picture
 *         content: { application/json: { schema: { $ref: "#/components/schemas/Session" } } }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *   delete:
 *     tags: [Auth]
 *     summary: Remove the profile picture
 *     responses:
 *       200:
 *         description: The account without a picture
 *         content: { application/json: { schema: { $ref: "#/components/schemas/Session" } } }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *
 * /auth/password:
 *   put:
 *     tags: [Auth]
 *     summary: Change the password
 *     description: Checks the current password, then signs out the other sessions.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string, format: password }
 *               newPassword: { type: string, format: password, minLength: 8, description: "At least 8 characters, with a letter and a digit" }
 *     responses:
 *       200:
 *         description: Changed; this session stays open
 *         content: { application/json: { schema: { $ref: "#/components/schemas/Session" } } }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *
 * /auth/verify-email:
 *   post:
 *     tags: [Auth]
 *     summary: Confirm an email address
 *     description: With the id and token of the link the email carried. Signs the user in.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, token]
 *             properties:
 *               userId: { type: integer }
 *               token: { type: string }
 *     responses:
 *       200:
 *         description: Confirmed and signed in
 *         content: { application/json: { schema: { $ref: "#/components/schemas/Session" } } }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *
 * /auth/resend-verification:
 *   post:
 *     tags: [Auth]
 *     summary: Send the confirmation email again
 *     description: Answers the same whether the account exists or not.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [email], properties: { email: { type: string, format: email } } }
 *     responses:
 *       200:
 *         description: Sent when the account exists and is not confirmed
 *         content: { application/json: { schema: { $ref: "#/components/schemas/Message" } } }
 *
 * /auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Email a password reset link
 *     description: Answers the same whether the account exists or not.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [email], properties: { email: { type: string, format: email } } }
 *     responses:
 *       200:
 *         description: Sent when the account exists
 *         content: { application/json: { schema: { $ref: "#/components/schemas/Message" } } }
 *
 * /auth/reset-password:
 *   post:
 *     tags: [Auth]
 *     summary: Set a new password with a reset link
 *     description: Signs out every session of the account.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, newPassword]
 *             properties:
 *               token: { type: string }
 *               newPassword: { type: string, format: password, minLength: 8 }
 *     responses:
 *       200:
 *         description: The password was changed
 *         content: { application/json: { schema: { $ref: "#/components/schemas/Message" } } }
 *       400: { $ref: "#/components/responses/BadRequest" }
 */

module.exports = router;
