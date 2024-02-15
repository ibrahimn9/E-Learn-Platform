const { body, query } = require("express-validator");
const Mooc = require("../models/mooc.model");
const validate = require("../middlewares/validator");
const { requiredText, optionalText, bodyId, searchQuery, listQuery } = require("./common");

// Runs after multer: the multipart fields are parsed by then
exports.uploadMoocValidator = [
  body("mooc").custom((value, { req }) => {
    if (!req.file) throw new Error('A video file is required (field "mooc")');
    return true;
  }),
  requiredText("videoTitle", 255, "videoTitle"),
  requiredText("videoDescription", 5000, "videoDescription"),
  bodyId("moduleId"),
  validate,
];

exports.updateMoocValidator = [
  optionalText("title", 255, "title"),
  optionalText("description", 5000, "description"),
  validate,
];

exports.searchMoocValidator = [
  ...searchQuery("title", "description"),
  query("moduleId").optional().isInt({ min: 1 }).withMessage("moduleId must be a positive integer"),
  ...listQuery(Object.keys(Mooc.SORTABLE)),
  validate,
];
