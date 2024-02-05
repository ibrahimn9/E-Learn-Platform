const { body, check, validationResult } = require("express-validator");
const validatorMiddleware = require("../../middlewares/validator");
const { passwordValidator } = require("../passwordPolicy");

exports.uploadValidator = [
  body("file")
    .custom((value, { req }) => {
      if (!req.file) {
        throw new Error("CSV file is required");
      }
      return true;
    }),
  validatorMiddleware,
];

exports.uploadStudentValidator = [
  body("fullName")
    .notEmpty()
    .withMessage("Full name is required"),
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format"),
  // Optional: without a password the user receives an invitation email
  body("password").optional({ values: "falsy" }).custom(passwordValidator),
  body("idClass")
    .notEmpty()
    .withMessage("Class ID is required"),
  body("groupeNumber")
    .notEmpty()
    .withMessage("Group number is required"),
  validatorMiddleware // Your custom validator middleware to handle errors
];

exports.uploadTeacherValidator = [
  body("fullName")
    .notEmpty()
    .withMessage("Full name is required"),
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format"),
  // Optional: without a password the user receives an invitation email
  body("password").optional({ values: "falsy" }).custom(passwordValidator),
  validatorMiddleware // Your custom validator middleware to handle errors
];