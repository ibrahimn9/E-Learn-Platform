const validate = require("../middlewares/validator");
const { requiredText, optionalText } = require("./common");

// The module comes from the :moduleId route parameter
exports.chapterValidator = [
  requiredText("title", 255, "title"),
  optionalText("description", 5000, "description"),
  validate,
];
