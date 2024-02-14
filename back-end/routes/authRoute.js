const express = require("express");
const { validateIdParams } = require("../validators/common");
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
const { signInValidator, emailValidator } = require("../validators/authValidator.js");
const {
  resetPasswordValidator,
  verifyAccountValidator,
} = require("../validators/resetPasswordValidator.js");
const { loginLimiter, emailLimiter } = require("../middlewares/rateLimit.js");
const router = express.Router();
validateIdParams(router);

router.post("/signIn", loginLimiter, signInValidator, signInController);
// /api/v1/auth/:userId/verify/:token
router.get("/:userId/verify/:token", verifyAccountValidator, verifyUserAccountCtrl);

router.post("/resend-Email", emailLimiter, emailValidator, resendEmail);

router.post(
  "/forgot-password",
  emailLimiter,
  emailValidator,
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
