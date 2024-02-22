const { body } = require("express-validator");
const validate = require("../middlewares/validator");
const { passwordValidator } = require("../utils/passwordPolicy");
const { requiredText } = require("./common");

const email = () =>
  body("email")
    .isString()
    .withMessage("Email is required")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .bail()
    .isEmail()
    .withMessage("Invalid email")
    .bail()
    .isLength({ max: 255 })
    .withMessage("Invalid email");

// One-time tokens are 32 random bytes in hex
const token = () =>
  body("token")
    .isString()
    .bail()
    .matches(/^[0-9a-f]{64}$/i)
    .withMessage("Invalid or expired link");

exports.signInValidator = [
  email(),
  // Sign-in only checks presence: the password policy applies when it is set
  body("password")
    .isString()
    .withMessage("Password is required")
    .bail()
    .notEmpty()
    .withMessage("Password is required")
    .bail()
    .isLength({ max: 128 })
    .withMessage("Invalid email or password"),
  validate,
];

exports.emailValidator = [email(), validate];

exports.verifyEmailValidator = [
  body("userId").isInt({ min: 1 }).withMessage("Invalid or expired link").toInt(),
  token(),
  validate,
];

exports.resetPasswordValidator = [
  token(),
  body("newPassword")
    .isString()
    .withMessage("Password is required")
    .bail()
    .notEmpty()
    .withMessage("Password is required")
    .bail()
    .custom(passwordValidator),
  validate,
];

// --- the signed-in user's own account ---

// Either or both of the name and the notification emails setting
exports.updateMeValidator = [
  body().custom((value) => {
    if (value?.fullName === undefined && value?.emailNotifications === undefined) {
      throw new Error("Nothing to change");
    }
    return true;
  }),
  requiredText("fullName", 255, "Full name").optional(),
  body("emailNotifications")
    .optional()
    .isBoolean({ strict: true })
    .withMessage("emailNotifications must be true or false")
    .toBoolean(),
  validate,
];

exports.changePasswordValidator = [
  body("currentPassword")
    .isString()
    .withMessage("The current password is required")
    .bail()
    .notEmpty()
    .withMessage("The current password is required"),
  body("newPassword")
    .isString()
    .withMessage("Password is required")
    .bail()
    .notEmpty()
    .withMessage("Password is required")
    .bail()
    .custom(passwordValidator),
  validate,
];
