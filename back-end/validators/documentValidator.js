const { body } = require("express-validator");
const validate = require("../middlewares/validator");
const { requiredText, optionalText } = require("./common");

// Runs after multer: the multipart fields are parsed by then
exports.documentValidator = [
  body("file").custom((value, { req }) => {
    if (!req.file) throw new Error("file is required");
    return true;
  }),
  requiredText("title", 255, "title"),
  requiredText("type", 50, "type"),
  optionalText("description", 5000, "description"),
  validate,
];
