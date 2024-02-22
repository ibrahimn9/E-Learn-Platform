const asyncHandler = require("express-async-handler");
const attemptService = require("../services/attemptService");

/**
 * @desc    Open a quiz: the questions to answer and, for a student, the
 *          seconds left (the timer runs on the server)
 * @route   POST /api/v1/quizzes/:quizId/attempt
 * @access  student assigned to the quiz, teacher (preview)
 */
const startAttempt = asyncHandler(async (req, res) => {
	const data = await attemptService.startAttempt(req.params.quizId, req.user, req.role);
	res.status(200).json({ data });
});

/**
 * @desc    Submit the answers (once, before the deadline and the time limit)
 * @route   POST /api/v1/quizzes/:quizId/results
 * @access  student assigned to the quiz
 */
const submitResult = asyncHandler(async (req, res) => {
	const { score, total } = await attemptService.submitAnswers(
		req.params.quizId,
		req.user.id,
		req.body.responses
	);
	res.status(200).json({ message: `You got ${score} of ${total}`, data: { score, total } });
});

/**
 * @desc    Every student's result for a quiz
 * @route   GET /api/v1/quizzes/:quizId/results
 * @access  teacher of the module, admin
 */
const listQuizResults = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await attemptService.resultsOfQuiz(req.params.quizId) });
});

/**
 * @desc    The signed-in student's results in a module
 * @route   GET /api/v1/modules/:moduleId/results
 * @access  student of the module
 */
const listMyModuleResults = asyncHandler(async (req, res) => {
	const data = await attemptService.resultsOfStudent(req.params.moduleId, req.user.id);
	res.status(200).json({ data });
});

/**
 * @desc    The answers given in a quiz next to the right ones. A student
 *          reviews their own once the deadline has passed (if the quiz
 *          allows it); a teacher or admin gives ?studentId=
 * @route   GET /api/v1/quizzes/:quizId/review
 * @access  student assigned to the quiz, teacher of the module, admin
 */
const getReview = asyncHandler(async (req, res) => {
	const asTeacher = req.role !== "student";
	const studentId = asTeacher ? Number(req.query.studentId) : req.user.id;
	const data = await attemptService.reviewOf(Number(req.params.quizId), studentId, { asTeacher });
	res.status(200).json({ data });
});

module.exports = { startAttempt, submitResult, listQuizResults, listMyModuleResults, getReview };
