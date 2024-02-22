const { body, query } = require("express-validator");
const validate = require("../middlewares/validator");
const { requiredText, optionalText } = require("./common");
const { QUESTION_TYPES, DEFAULT_TYPE, checkOptions } = require("../utils/questionTypes");

/**
 * The options of a question, checked against its type (see
 * utils/questionTypes) and cleaned up. `typeOf` finds the type in the
 * request; without one (an edit that keeps the type), the service checks
 * the options against the stored type.
 */
const optionList = (field, typeOf) =>
  body(field)
    .custom((options, { req, path }) => {
      const type = typeOf(req, path);
      const checked = checkOptions(type ?? DEFAULT_TYPE, options);
      if ("error" in checked && (type || !Array.isArray(options))) throw new Error(checked.error);
      return true;
    })
    .customSanitizer((options, { req, path }) => {
      const type = typeOf(req, path);
      if (!type) return options;
      const checked = checkOptions(type, options);
      return "options" in checked ? checked.options : options;
    });

const type = (field) =>
  body(field)
    .optional()
    .isIn(QUESTION_TYPES)
    .withMessage(`type must be one of ${QUESTION_TYPES.join(", ")}`);

const note = (field) =>
  body(field)
    .optional({ values: "falsy" })
    .isFloat({ min: 0, max: 100 })
    .withMessage("note must be a number between 0 and 100")
    .toFloat();

/** "options[3]" -> 3 */
const indexIn = (path) => Number(/\[(\d+)\]/.exec(path)?.[1]);

exports.addQuestionValidator = [
  requiredText("questionText", 5000, "Question text"),
  type("type"),
  note("note"),
  optionList("options", (req) => req.body.type ?? DEFAULT_TYPE),
  validate,
];

exports.addQuestionsValidator = [
  body("questions")
    .isArray({ min: 1, max: 100 })
    .withMessage("questions must hold between 1 and 100 questions"),
  requiredText("questions.*.text", 5000, "Question text"),
  type("questions.*.type"),
  note("questions.*.note"),
  body("options")
    .isArray()
    .withMessage("options must be an array with one option list per question")
    .bail()
    .custom((lists, { req }) => {
      if (lists.length !== (req.body.questions || []).length) {
        throw new Error("options must have one option list per question");
      }
      return true;
    }),
  optionList("options.*", (req, path) => req.body.questions?.[indexIn(path)]?.type ?? DEFAULT_TYPE),
  validate,
];

exports.updateQuestionValidator = [
  optionalText("questionText", 5000, "Question text"),
  type("type"),
  note("note"),
  optionList("options", (req) => req.body.type ?? null).optional(),
  validate,
];

exports.importQuestionsValidator = [
  body("questionIds")
    .isArray({ min: 1, max: 100 })
    .withMessage("questionIds must hold between 1 and 100 question ids"),
  body("questionIds.*").isInt({ min: 1 }).withMessage("questionIds must only hold question ids").toInt(),
  validate,
];

exports.questionBankValidator = [
  query("search")
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage("search must be at most 100 characters"),
  validate,
];
