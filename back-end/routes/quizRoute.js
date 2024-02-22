const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const {
  searchQuizzes,
  createQuiz,
  getQuiz,
  updateQuiz,
  deleteQuiz,
  listMyQuizzes,
} = require("../controllers/quizController");
const {
  listQuestions,
  addQuestion,
  addQuestions,
  importQuestions,
} = require("../controllers/questionController");
const { startAttempt, submitResult, listQuizResults, getReview } = require("../controllers/resultController");
const {
  createQuizValidator,
  editQuizValidator,
  searchQuizValidator,
} = require("../validators/quizValidator");
const {
  addQuestionValidator,
  addQuestionsValidator,
  importQuestionsValidator,
} = require("../validators/questionValidator");
const { submitResultValidator, reviewValidator } = require("../validators/resultValidator");

// /api/v1/quizzes (a module's quizzes: GET /modules/:moduleId/quizzes)
const router = validateIdParams(express.Router());
router.use(protect);

router
  .route("/")
  .get(allowedTo("teacher", "admin"), searchQuizValidator, searchQuizzes)
  .post(
    allowedTo("teacher"),
    createQuizValidator,
    requireModuleAccess(moduleOf.body("moduleId")),
    createQuiz
  );
// every quiz of the signed-in student, across modules
router.get("/mine", allowedTo("student"), listMyQuizzes);

// Everything below /:quizId needs access to the quiz's module
router.use("/:quizId", requireModuleAccess(moduleOf.quiz("quizId")));

router
  .route("/:quizId")
  .get(getQuiz)
  .put(allowedTo("teacher"), editQuizValidator, updateQuiz)
  .delete(allowedTo("teacher"), deleteQuiz);

// The teacher's view of the questions, with the right answers
router
  .route("/:quizId/questions")
  .get(allowedTo("teacher", "admin"), listQuestions)
  .post(allowedTo("teacher"), addQuestionValidator, addQuestion);
router.post("/:quizId/questions/bulk", allowedTo("teacher"), addQuestionsValidator, addQuestions);
// copies of questions from the bank (GET /modules/:moduleId/questions)
router.post("/:quizId/questions/import", allowedTo("teacher"), importQuestionsValidator, importQuestions);

// A student starts (or resumes) an attempt: the questions without answers
// and the seconds left. A teacher may preview the student view.
router.post("/:quizId/attempt", allowedTo("student", "teacher"), startAttempt);

router
  .route("/:quizId/results")
  .get(allowedTo("teacher", "admin"), listQuizResults)
  .post(allowedTo("student"), submitResultValidator, submitResult);

// The answers next to the right ones: a student's own after the deadline,
// any student's for the teacher (?studentId=)
router.get("/:quizId/review", allowedTo("student", "teacher", "admin"), reviewValidator, getReview);

module.exports = router;
