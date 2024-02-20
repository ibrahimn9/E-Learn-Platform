const { body } = require("express-validator");
const validate = require("../middlewares/validator");
const { requiredText, optionalText, bodyId, bodyDate } = require("./common");

/** What the assignment is marked out of (20 when not given). */
const maxGrade = () =>
  body("maxGrade")
    .optional({ values: "falsy" })
    .isFloat({ gt: 0, max: 1000 })
    .withMessage("The maximum grade must be a number above 0, at most 1000")
    .toFloat();

// "End time is in the future" needs the clock: the controller checks it.
exports.createAssignmentValidator = [
  requiredText("name", 255, "Name"),
  optionalText("description", 5000, "Description"),
  bodyId("moduleId"),
  bodyDate("timeEnd"),
  maxGrade(),
  validate,
];

exports.updateAssignmentValidator = [
  optionalText("name", 255, "Name"),
  optionalText("description", 5000, "Description"),
  bodyId("moduleId", { optional: true }),
  bodyDate("timeEnd", { optional: true }),
  maxGrade(),
  validate,
];
