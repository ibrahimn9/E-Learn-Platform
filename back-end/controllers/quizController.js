const asyncHandler = require("express-async-handler");
const quizService = require("../services/quizService");
const Quiz = require("../models/quiz.model");
const { listOptions } = require("../utils/listQuery");

/**
 * @desc    Search quizzes by name and module (paginated)
 * @route   GET /api/v1/quizzes?quizName=&moduleId=
 * @access  admin, teacher (their modules)
 */
const searchQuizzes = asyncHandler(async (req, res) => {
	const { rows, meta } = await quizService.searchQuizzes(
		req.query,
		listOptions(req.query, Quiz.SORT_SPEC),
		req.user,
		req.role
	);
	res.status(200).json({ data: rows, meta });
});

/**
 * @desc    Create a quiz; every student of the module gets it
 * @route   POST /api/v1/quizzes
 * @access  teacher of the module
 */
const createQuiz = asyncHandler(async (req, res) => {
	const id = await quizService.createQuiz(req.body, req.user.id);
	res.status(201).json({ message: "Quiz created successfully", data: { id } });
});

/**
 * @route   GET /api/v1/quizzes/:quizId
 * @access  users with access to the module
 */
const getQuiz = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await quizService.getQuiz(req.params.quizId) });
});

/**
 * @desc    Change the name, duration or deadline
 * @route   PUT /api/v1/quizzes/:quizId
 * @access  teacher of the module
 */
const updateQuiz = asyncHandler(async (req, res) => {
	await quizService.updateQuiz(req.params.quizId, req.body);
	res.status(200).json({ message: "Quiz updated successfully" });
});

/**
 * @route   DELETE /api/v1/quizzes/:quizId
 * @access  teacher of the module
 */
const deleteQuiz = asyncHandler(async (req, res) => {
	await quizService.deleteQuiz(req.params.quizId);
	res.status(204).send();
});

/**
 * @desc    The quizzes of a module (a student: theirs, with the attempt state)
 * @route   GET /api/v1/modules/:moduleId/quizzes
 * @access  users with access to the module
 */
const listModuleQuizzes = asyncHandler(async (req, res) => {
	const data = await quizService.quizzesOfModule(req.params.moduleId, req.user, req.role);
	res.status(200).json({ data });
});

/**
 * @route   GET /api/v1/teachers/:teacherId/quizzes
 * @access  the teacher, admin
 */
const listTeacherQuizzes = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await quizService.quizzesOfTeacher(req.params.teacherId) });
});

/**
 * @desc    Every quiz assigned to the signed-in student
 * @route   GET /api/v1/quizzes/mine
 * @access  student
 */
const listMyQuizzes = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await quizService.quizzesOfStudent(req.user.id) });
});

module.exports = {
	searchQuizzes,
	createQuiz,
	getQuiz,
	updateQuiz,
	deleteQuiz,
	listModuleQuizzes,
	listTeacherQuizzes,
	listMyQuizzes,
};
