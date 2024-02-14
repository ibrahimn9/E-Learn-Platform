const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { updateQuestion, deleteQuestion } = require("../controllers/questionController");
const { updateQuestionValidator } = require("../validators/questionValidator");

// /api/v1/questions (a quiz's questions: /quizzes/:quizId/questions)
const router = validateIdParams(express.Router());
router.use(protect, allowedTo("teacher"));

const questionAccess = requireModuleAccess(moduleOf.question("questionId"));

router
  .route("/:questionId")
  .put(questionAccess, updateQuestionValidator, updateQuestion)
  .delete(questionAccess, deleteQuestion);

module.exports = router;
