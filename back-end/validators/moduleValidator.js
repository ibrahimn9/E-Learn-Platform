const { body } = require("express-validator");
const validate = require("../middlewares/validator");
const { requiredText, optionalText, bodyId, bodyIdList, searchQuery, listQuery } = require("./common");
const Module = require("../models/module.model");

const semester = () =>
  body("semester")
    .isIn(["S1", "S2", "s1", "s2"])
    .withMessage("semester must be S1 or S2")
    .customSanitizer((value) => String(value).toUpperCase());

exports.createModuleValidator = [
  requiredText("name", 255, "Module name"),
  optionalText("description", 5000, "description"),
  semester(),
  ...bodyIdList("classes"),
  ...bodyIdList("teachers"),
  bodyId("editor"),
  validate,
];

exports.updateModuleValidator = [
  optionalText("name", 255, "Module name"),
  optionalText("description", 5000, "description"),
  semester().optional({ values: "falsy" }),
  ...bodyIdList("teachers", { optional: true }),
  bodyId("editor", { optional: true }),
  validate,
];

exports.searchModuleValidator = [
  ...searchQuery("name", "semester", "editor", "className", "specialty"),
  ...listQuery(Object.keys(Module.SORTABLE)),
  validate,
];
