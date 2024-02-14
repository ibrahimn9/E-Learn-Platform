const express = require("express");
const {
  signInController,
  verifyUserAccountCtrl,
  logoutController,
  forgotPasswordController,
  resetPasswordController,
  resendEmail,
  getMe,
  protect,
} = require("../controllers/authController");
const {
  signInValidator,
  emailValidator,
  verifyEmailValidator,
  resetPasswordValidator,
} = require("../validators/authValidator");
const { loginLimiter, emailLimiter } = require("../middlewares/rateLimit");

// /api/v1/auth
const router = express.Router();

router.post("/sign-in", loginLimiter, signInValidator, signInController);
router.post("/sign-out", logoutController);
router.get("/me", protect, getMe);

// One-time tokens travel in the body, never in a URL that ends up in logs
router.post("/verify-email", emailLimiter, verifyEmailValidator, verifyUserAccountCtrl);
router.post("/resend-verification", emailLimiter, emailValidator, resendEmail);
router.post("/forgot-password", emailLimiter, emailValidator, forgotPasswordController);
router.post("/reset-password", emailLimiter, resetPasswordValidator, resetPasswordController);

module.exports = router;
