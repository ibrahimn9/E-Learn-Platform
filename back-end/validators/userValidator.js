const { body, query } = require("express-validator");
const validate = require("../middlewares/validator");
const { passwordValidator } = require("../utils/passwordPolicy");
const { requiredText, optionalText, bodyId, searchQuery, listQuery } = require("./common");
const User = require("../models/user.model");

const email = (optional = false) => {
  const chain = body("email");
  if (optional) chain.optional({ values: "falsy" });
  return chain
    .isString()
    .withMessage("Email is required")
    .bail()
    .trim()
    .isEmail()
    .withMessage("Invalid email format")
    .bail()
    .isLength({ max: 255 })
    .withMessage("Email is too long");
};

// Optional: without a password the user receives an invitation email
const password = () => body("password").optional({ values: "falsy" }).custom(passwordValidator);

const groupNumber = (optional = false) => {
  const chain = body("groupeNumber");
  if (optional) chain.optional({ values: "falsy" });
  return chain
    .isInt({ min: 1, max: 99 })
    .withMessage("Group number must be a whole number between 1 and 99")
    .toInt();
};

exports.uploadValidator = [
  body("file").custom((value, { req }) => {
    if (!req.file) throw new Error("CSV file is required");
    return true;
  }),
  validate,
];

exports.uploadStudentValidator = [
  requiredText("fullName", 255, "Full name"),
  email(),
  password(),
  bodyId("idClass"),
  groupNumber(),
  validate,
];

exports.uploadTeacherValidator = [
  requiredText("fullName", 255, "Full name"),
  email(),
  password(),
  validate,
];

// groupeNumber moves the student to that group of their class;
// idClass (optional) moves them to another class
exports.updateStudentValidator = [
  optionalText("fullName", 255, "Full name"),
  email(true),
  groupNumber(true),
  bodyId("idClass", { optional: true }),
  validate,
];

exports.searchUserValidator = [
  query("role")
    .optional()
    .isIn(["student", "teacher", "editor"])
    .withMessage("role must be student, teacher or editor"),
  ...searchQuery("name", "email"),
  ...listQuery(Object.keys(User.SORTABLE)),
  validate,
];
