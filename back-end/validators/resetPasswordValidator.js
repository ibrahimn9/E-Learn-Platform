const { body, param } = require("express-validator");
const validate = require("../middlewares/validator");
const { passwordValidator } = require("../utils/passwordPolicy");

// One-time tokens are 32 random bytes in hex
const token = () =>
  param("token")
    .matches(/^[0-9a-f]{64}$/i)
    .withMessage("Invalid or expired link");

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

exports.verifyAccountValidator = [
  token(),
  validate,
];
