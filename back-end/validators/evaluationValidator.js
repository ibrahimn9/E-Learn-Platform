const validate = require("../middlewares/validator");
const { requiredText, bodyId } = require("./common");

exports.evaluateValidator = [
  bodyId("studentId"),
  requiredText("status", 100, "status"),
  validate,
];
