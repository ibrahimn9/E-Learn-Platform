const express = require("express");

// mergeParams gives access to :quizId when mounted under /quiz/:quizId/questions
const router = express.Router({ mergeParams: true });
const {
	addSingleQuestion,
	setQuizIdToBody,
	addMultipleQuestion,
	getQuestionsQuiz,
	updateQuestion,
	deleteQuestion,
	getQuestionsQuizStudent,
} = require("../controllers/questionController");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");

// Module access is checked against the quiz (route param or body.idQuiz)
const quizAccess = requireModuleAccess(moduleOf.quiz("quizId"));

router
	.route("/")
	.post(protect, allowedTo("teacher"), setQuizIdToBody, quizAccess, addSingleQuestion)
	.get(protect, setQuizIdToBody, quizAccess, getQuestionsQuiz);

router.post(
	"/multiple",
	protect,
	allowedTo("teacher"),
	setQuizIdToBody,
	quizAccess,
	addMultipleQuestion
);

router
	.route("/:questionId")
	.put(
		protect,
		allowedTo("teacher"),
		requireModuleAccess(moduleOf.question("questionId")),
		updateQuestion
	)
	.delete(
		protect,
		allowedTo("teacher"),
		requireModuleAccess(moduleOf.question("questionId")),
		deleteQuestion
	);

router.get(
	"/:idQuiz/student",
	protect,
	allowedTo("student", "teacher"),
	requireModuleAccess(moduleOf.quiz("idQuiz")),
	getQuestionsQuizStudent
);

module.exports = router;
