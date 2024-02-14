const express = require("express");
const { validateIdParams } = require("../validators/common");

// mergeParams gives access to :quizId when mounted under /quiz/:quizId/questions
const router = express.Router({ mergeParams: true });
validateIdParams(router);
const {
	addSingleQuestion,
	addMultipleQuestion,
	getQuestionsQuiz,
	updateQuestion,
	deleteQuestion,
	getQuestionsQuizStudent,
} = require("../controllers/questionController");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const {
	addQuestionValidator,
	addQuestionsValidator,
	updateQuestionValidator,
} = require("../validators/questionValidator");
const { resolveQuizId } = require("../middlewares/quizId");

// Module access is checked against the quiz: :quizId, else body/query quizId
const quizAccess = requireModuleAccess(moduleOf.quiz("quizId"));

router
	.route("/")
	.post(protect, allowedTo("teacher"), resolveQuizId, quizAccess, addQuestionValidator, addSingleQuestion)
	.get(protect, resolveQuizId, quizAccess, getQuestionsQuiz);

router.post(
	"/multiple",
	protect,
	allowedTo("teacher"),
	resolveQuizId,
	quizAccess,
	addQuestionsValidator,
	addMultipleQuestion
);

router
	.route("/:questionId")
	.put(
		protect,
		allowedTo("teacher"),
		requireModuleAccess(moduleOf.question("questionId")),
		updateQuestionValidator,
		updateQuestion
	)
	.delete(
		protect,
		allowedTo("teacher"),
		requireModuleAccess(moduleOf.question("questionId")),
		deleteQuestion
	);

router.get(
	"/:quizId/student",
	protect,
	allowedTo("student", "teacher"),
	quizAccess,
	getQuestionsQuizStudent
);

module.exports = router;
