const asyncHandler = require("express-async-handler");
const questionService = require("../services/questionService");

/**
 * @desc    The questions of a quiz with their options and the total score
 *          (only teachers see the correct options)
 * @route   GET /api/v1/quizzes/:quizId/questions
 * @access  teacher of the module, admin
 */
const listQuestions = asyncHandler(async (req, res) => {
	const data = await questionService.questionsOfQuiz(req.params.quizId, {
		showAnswers: req.role === "teacher",
	});
	res.status(200).json({ data });
});

/**
 * @route   POST /api/v1/quizzes/:quizId/questions
 * @access  teacher of the module
 */
const addQuestion = asyncHandler(async (req, res) => {
	await questionService.addQuestion(req.params.quizId, req.body);
	res.status(201).json({ message: "Question added successfully" });
});

/**
 * @desc    Add several questions at once (all or none)
 * @route   POST /api/v1/quizzes/:quizId/questions/bulk
 * @access  teacher of the module
 */
const addQuestions = asyncHandler(async (req, res) => {
	await questionService.addQuestions(req.params.quizId, req.body);
	res.status(201).json({ message: "Questions added successfully" });
});

/**
 * @desc    Update a question; a list of options replaces the old ones
 * @route   PUT /api/v1/questions/:questionId
 * @access  teacher of the module
 */
const updateQuestion = asyncHandler(async (req, res) => {
	await questionService.updateQuestion(req.params.questionId, req.body || {});
	res.status(200).json({ message: "Question updated successfully" });
});

/**
 * @route   DELETE /api/v1/questions/:questionId
 * @access  teacher of the module
 */
const deleteQuestion = asyncHandler(async (req, res) => {
	await questionService.deleteQuestion(req.params.questionId);
	res.status(204).send();
});

module.exports = { listQuestions, addQuestion, addQuestions, updateQuestion, deleteQuestion };
