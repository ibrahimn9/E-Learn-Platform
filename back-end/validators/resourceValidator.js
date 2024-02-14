const { body } = require("express-validator");
const validate = require("../middlewares/validator");
const { requiredText, optionalText, bodyId, httpUrl, searchQuery } = require("./common");

exports.createResourceValidator = [
  requiredText("type", 20, "type"),
  optionalText("description", 5000, "description"),
  httpUrl(requiredText("link", 1000, "link").bail(), "link"),
  bodyId("idModule"),
  validate,
];

exports.updateResourceValidator = [
  optionalText("description", 5000, "description"),
  httpUrl(body("link").optional({ values: "falsy" }).isLength({ max: 1000 }).bail(), "link"),
  validate,
];

exports.searchResourceValidator = [...searchQuery("description", "type"), validate];
