const validate = require("../middlewares/validator");
const { requiredText, optionalText, bodyId, bodyDate } = require("./common");

// "End time is in the future" needs the clock: the controller checks it.
exports.createAssignmentValidator = [
  requiredText("name", 255, "Name"),
  optionalText("description", 5000, "Description"),
  bodyId("moduleId"),
  bodyDate("timeEnd"),
  validate,
];

exports.updateAssignmentValidator = [
  optionalText("name", 255, "Name"),
  optionalText("description", 5000, "Description"),
  bodyId("moduleId", { optional: true }),
  bodyDate("timeEnd", { optional: true }),
  validate,
];
