const { body } = require("express-validator");
const validate = require("../middlewares/validator");
const { requiredText, searchQuery } = require("./common");

exports.addSpecialtyValidator = [
  requiredText("specialty", 100, "specialty"),
  body("className")
    .isIn(["2CS", "3CS", "2cs", "3cs"])
    .withMessage("className must be 2CS or 3CS")
    .customSanitizer((value) => String(value).toUpperCase()),
  validate,
];

exports.updateSpecialtyValidator = [requiredText("specialty", 100, "specialty"), validate];

exports.searchClassValidator = [...searchQuery("className", "specialty"), validate];
