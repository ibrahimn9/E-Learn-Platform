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

/**
 * @desc    The question bank of a module: the questions of all its quizzes
 *          with their answers (?search= filters by text)
 * @route   GET /api/v1/modules/:moduleId/questions
 * @access  teacher of the module
 */
const listQuestionBank = asyncHandler(async (req, res) => {
	const data = await questionService.bankOfModule(req.params.moduleId, { search: req.query.search });
	res.status(200).json({ data });
});

/**
 * @desc    Copy questions of the bank into the quiz ({ questionIds })
 * @route   POST /api/v1/quizzes/:quizId/questions/import
 * @access  teacher of the quiz's module and of the questions' modules
 */
const importQuestions = asyncHandler(async (req, res) => {
	const count = await questionService.importQuestions(req.params.quizId, req.body.questionIds, req.user, req.role);
	res.status(201).json({ message: `${count} question${count === 1 ? "" : "s"} added`, data: { count } });
});

module.exports = { listQuestions, addQuestion, addQuestions, updateQuestion, deleteQuestion, listQuestionBank, importQuestions };
