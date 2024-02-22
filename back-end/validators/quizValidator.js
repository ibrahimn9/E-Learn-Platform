const { body, query } = require("express-validator");
const Quiz = require("../models/quiz.model");
const validate = require("../middlewares/validator");
const { MAX_DURATION_MINUTES } = require("../utils/quizTiming");
const { requiredText, optionalText, bodyId, bodyDate, searchQuery, listQuery } = require("./common");

const duration = () =>
  body("duration")
    .isInt({ min: 1, max: MAX_DURATION_MINUTES })
    .withMessage(`duration must be a whole number of minutes between 1 and ${MAX_DURATION_MINUTES}`)
    .toInt();

/** The quiz settings: shuffling for each student, review after the deadline. */
const settings = () =>
  ["shuffleQuestions", "shuffleOptions", "reviewAfterDeadline"].map((field) =>
    body(field)
      .optional()
      .isBoolean({ strict: true })
      .withMessage(`${field} must be true or false`)
      .toBoolean()
  );

// The "end time leaves the full duration from now" rule needs the clock and,
// on edit, the stored quiz: the controller checks it.
exports.createQuizValidator = [
  requiredText("quizName", 255, "Quiz name"),
  bodyId("moduleId"),
  duration(),
  bodyDate("endTime"),
  ...settings(),
  validate,
];

exports.editQuizValidator = [
  optionalText("quizName", 255, "Quiz name"),
  duration().optional({ values: "falsy" }),
  bodyDate("timeEnd", { optional: true }),
  ...settings(),
  validate,
];

exports.searchQuizValidator = [
  ...searchQuery("quizName"),
  query("moduleId").optional().isInt({ min: 1 }).withMessage("moduleId must be a positive integer"),
  ...listQuery(Object.keys(Quiz.SORTABLE)),
  validate,
];
