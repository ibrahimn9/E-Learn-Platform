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

// A day of video at most: positions come from the browser's player
exports.videoProgressValidator = [
  body("position")
    .exists({ values: "null" })
    .withMessage("position is required")
    .bail()
    .isFloat({ min: 0, max: 86400 })
    .withMessage("position must be a number of seconds between 0 and 86400")
    .toFloat(),
  body("completed").optional().isBoolean({ strict: true }).withMessage("completed must be true or false"),
  validate,
];

exports.searchMoocValidator = [
  ...searchQuery("title", "description"),
  query("moduleId").optional().isInt({ min: 1 }).withMessage("moduleId must be a positive integer"),
  ...listQuery(Object.keys(Mooc.SORTABLE)),
  validate,
];
