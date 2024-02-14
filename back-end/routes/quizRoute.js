const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const {
  createQuiz,
  deleteQuiz,
  editQuiz,
  getQuizById,
  searchQuiz,
  getStudentQuiz,
} = require("../controllers/quizController");
const {
  addSingleQuestion,
  addMultipleQuestion,
  getQuestionsQuiz,
  getQuestionsQuizStudent,
} = require("../controllers/questionController");
const { submitResult, getQuizResults } = require("../controllers/resultController");
const {
  createQuizValidator,
  editQuizValidator,
  searchQuizValidator,
} = require("../validators/quizValidator");
const {
  addQuestionValidator,
  addQuestionsValidator,
} = require("../validators/questionValidator");
const { submitResultValidator } = require("../validators/resultValidator");

// /api/v1/quizzes (a module's quizzes: GET /modules/:moduleId/quizzes)
const router = validateIdParams(express.Router());
router.use(protect);

router
  .route("/")
  .get(allowedTo("teacher", "admin"), searchQuizValidator, searchQuiz)
  .post(
    allowedTo("teacher"),
    createQuizValidator,
    requireModuleAccess(moduleOf.body("moduleId")),
    createQuiz
  );
// every quiz of the signed-in student, across modules
router.get("/mine", allowedTo("student"), getStudentQuiz);

// Everything below /:quizId needs access to the quiz's module
router.use("/:quizId", requireModuleAccess(moduleOf.quiz("quizId")));

router
  .route("/:quizId")
  .get(getQuizById)
  .put(allowedTo("teacher"), editQuizValidator, editQuiz)
  .delete(allowedTo("teacher"), deleteQuiz);

// The teacher's view of the questions, with the right answers
router
  .route("/:quizId/questions")
  .get(allowedTo("teacher", "admin"), getQuestionsQuiz)
  .post(allowedTo("teacher"), addQuestionValidator, addSingleQuestion);
router.post("/:quizId/questions/bulk", allowedTo("teacher"), addQuestionsValidator, addMultipleQuestion);

// A student starts (or resumes) an attempt: the questions without answers
// and the seconds left. A teacher may preview the student view.
router.post("/:quizId/attempt", allowedTo("student", "teacher"), getQuestionsQuizStudent);

router
  .route("/:quizId/results")
  .get(allowedTo("teacher", "admin"), getQuizResults)
  .post(allowedTo("student"), submitResultValidator, submitResult);

module.exports = router;
