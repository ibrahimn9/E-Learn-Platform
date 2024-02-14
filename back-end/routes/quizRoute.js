const express = require("express");
const { validateIdParams } = require("../validators/common");
const router = express.Router();
validateIdParams(router);

const {
	createQuiz,
	deleteQuiz,
	editQuiz,
	getQuizById,
	fetchQuizByModule,
	searchQuiz,
	fetchQuizByTeacher,
	getStudentQuiz,
} = require("../controllers/quizController");
const resultRoute = require("./resultRoute");
const questionRoute = require("./questionRoute");
const { protect, allowedTo } = require("../controllers/authController");
const {
	requireModuleAccess,
	requireSelf,
	moduleOf,
} = require("../middlewares/access");
const {
	createQuizValidator,
	editQuizValidator,
	searchQuizValidator,
} = require("../validators/quizValidator");

// Nested routes: /api/v1/quiz/:quizId/result and /api/v1/quiz/:quizId/questions
router.use("/:quizId/result", resultRoute);
router.use(
	"/:quizId/questions",
	protect,
	allowedTo("student", "teacher"),
	requireModuleAccess(moduleOf.quiz("quizId")),
	questionRoute
);

router
	.route("/")
	.post(
		protect,
		allowedTo("teacher"),
		createQuizValidator,
		requireModuleAccess(moduleOf.body("moduleId")),
		createQuiz
	)
	.get(protect, allowedTo("teacher", "admin"), searchQuizValidator, searchQuiz);

router.get("/student", protect, allowedTo("student"), getStudentQuiz);

router.get(
	"/module/:moduleId",
	protect,
	requireModuleAccess(moduleOf.param("moduleId")),
	fetchQuizByModule
);
router.get(
	"/teacher/:teacherId",
	protect,
	allowedTo("teacher"),
	requireSelf("teacherId"),
	fetchQuizByTeacher
);

router
	.route("/:quizId")
	.get(protect, requireModuleAccess(moduleOf.quiz("quizId")), getQuizById)
	.put(
		protect,
		allowedTo("teacher"),
		requireModuleAccess(moduleOf.quiz("quizId")),
		editQuizValidator,
		editQuiz
	)
	.delete(
		protect,
		allowedTo("teacher"),
		requireModuleAccess(moduleOf.quiz("quizId")),
		deleteQuiz
	);

module.exports = router;
