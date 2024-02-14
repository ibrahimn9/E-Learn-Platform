const { body } = require("express-validator");
const validate = require("../middlewares/validator");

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
