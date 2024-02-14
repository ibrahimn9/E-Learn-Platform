const { body } = require("express-validator");
const validate = require("../middlewares/validator");
const { requiredText, optionalText, bodyIdList, searchQuery } = require("./common");

const groupNumber = () =>
  body("groupNumber")
    .isInt({ min: 1, max: 99 })
    .withMessage("groupNumber must be a whole number between 1 and 99")
    .toInt();

exports.createCohortValidator = [
  ...bodyIdList("teachers", { allowEmpty: true }),
  groupNumber(),
  requiredText("className", 50, "className"),
  optionalText("specialty", 100, "specialty"),
  validate,
];

exports.editCohortValidator = [
  ...bodyIdList("teachers", { allowEmpty: true }),
  groupNumber(),
  validate,
];

exports.searchCohortValidator = [
  ...searchQuery("specialty", "className", "groupNumber"),
  validate,
];
