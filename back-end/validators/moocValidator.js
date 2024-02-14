const { body } = require("express-validator");
const validate = require("../middlewares/validator");
const { requiredText, optionalText, bodyId, searchQuery } = require("./common");

// Runs after multer: the multipart fields are parsed by then
exports.uploadMoocValidator = [
  body("mooc").custom((value, { req }) => {
    if (!req.file) throw new Error('A video file is required (field "mooc")');
    return true;
  }),
  requiredText("videoTitle", 255, "videoTitle"),
  requiredText("videoDescription", 5000, "videoDescription"),
  bodyId("idModule"),
  validate,
];

exports.updateMoocValidator = [
  optionalText("title", 255, "title"),
  optionalText("description", 5000, "description"),
  validate,
];

exports.searchMoocValidator = [...searchQuery("title", "description"), validate];
