const { body } = require("express-validator");
const validate = require("../middlewares/validator");
const { requiredText, optionalText } = require("./common");

const MAX_OPTIONS = 10;

/** 2..10 options with a text each and at least one correct answer. */
const optionList = (field, label = field) =>
  body(field)
    .isArray({ min: 2, max: MAX_OPTIONS })
    .withMessage(`${label} must hold between 2 and ${MAX_OPTIONS} options`)
    .bail()
    .custom((options) => {
      for (const option of options) {
        if (!option || typeof option.text !== "string" || !option.text.trim()) {
          throw new Error("Every option needs a text");
        }
        if (option.text.length > 1000) {
          throw new Error("An option text must be at most 1000 characters");
        }
        if (![true, false, 0, 1, "true", "false"].includes(option.isCorrect)) {
          throw new Error("isCorrect must be true or false on every option");
        }
      }
      if (!options.some((option) => [true, 1, "true"].includes(option.isCorrect))) {
        throw new Error("At least one option must be correct");
      }
      return true;
    })
    .customSanitizer((options) =>
      options.map((option) => ({
        text: option.text.trim(),
        isCorrect: [true, 1, "true"].includes(option.isCorrect),
      }))
    );

const note = (field) =>
  body(field)
    .optional({ values: "falsy" })
    .isFloat({ min: 0, max: 100 })
    .withMessage("note must be a number between 0 and 100")
    .toFloat();

exports.addQuestionValidator = [
  requiredText("questionText", 5000, "Question text"),
  note("note"),
  optionList("options"),
  validate,
];

exports.addQuestionsValidator = [
  body("questions")
    .isArray({ min: 1, max: 100 })
    .withMessage("questions must hold between 1 and 100 questions"),
  requiredText("questions.*.text", 5000, "Question text"),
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
  optionList("options.*", "Each question"),
  validate,
];

exports.updateQuestionValidator = [
  optionalText("questionText", 5000, "Question text"),
  note("note"),
  optionList("options").optional(),
  validate,
];
