const { body } = require("express-validator");
const validate = require("../middlewares/validator");

exports.submitResultValidator = [
  body("responses")
    .optional()
    .isArray({ max: 500 })
    .withMessage("responses must be an array"),
  body("responses.*.questionId")
    .isInt({ min: 1 })
    .withMessage("Every response needs a questionId"),
  body("responses.*.userOptions")
    .optional()
    .isArray({ max: 20 })
    .withMessage("userOptions must be an array of option ids"),
  body("responses.*.userOptions.*")
    .isInt({ min: 1 })
    .withMessage("userOptions must only hold option ids"),
  validate,
];
