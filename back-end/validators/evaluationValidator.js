const { body } = require("express-validator");
const validate = require("../middlewares/validator");
const { optionalText, bodyId } = require("./common");

// A grade, a status (the older free-text evaluation) or both; the grade's
// upper bound is the assignment's maximum, which the service checks.
exports.evaluateValidator = [
  bodyId("studentId"),
  body("grade").custom((value, { req }) => {
    if ((value === undefined || value === null || value === "") && !req.body?.status) {
      throw new Error("Give a grade");
    }
    return true;
  }),
  body("grade")
    .optional({ values: "null" })
    .isFloat({ min: 0, max: 1000 })
    .withMessage("The grade must be a number, 0 or more")
    .toFloat(),
  optionalText("feedback", 5000, "Feedback"),
  optionalText("status", 100, "status"),
  validate,
];
