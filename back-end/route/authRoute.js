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
} = require("../controllers/authController.js");
const { signInValidator } = require("../utils/validator/authValidator.js");
const {
  forgetPasswordValidator,
} = require("../utils/validator/forgetPasswordValidator.js");
const {
  resetPasswordValidator,
} = require("../utils/validator/resetPasswordValidator.js");
const { loginLimiter, emailLimiter } = require("../middlewares/rateLimit.js");
const router = express.Router();

router.post("/signIn", loginLimiter, signInValidator, signInController);
// /api/v1/auth/:userId/verify/:token
router.get("/:userId/verify/:token", verifyUserAccountCtrl);

router.post("/resend-Email", emailLimiter, forgetPasswordValidator, resendEmail);

router.post(
  "/forgot-password",
  emailLimiter,
  forgetPasswordValidator,
  forgotPasswordController
);

// /api/v1/auth/me
router.get("/me", protect, getMe);

router.post(
  "/reset-password/:token",
  emailLimiter,
  resetPasswordValidator,
  resetPasswordController
);

router.post("/logOut", logoutController);

module.exports = router;
