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

module.exports = router;
