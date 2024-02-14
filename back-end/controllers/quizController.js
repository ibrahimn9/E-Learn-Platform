const asyncHandler = require("express-async-handler");
const { listOptions } = require("../utils/listQuery");
const withTransaction = require("../utils/transaction.js");
const ApiError = require("../utils/ApiError.js");
const Quiz = require("../models/quiz.model.js");
const module_cohorte_association = require("../models/moduleCohort.model.js");
const quizStudentModel = require("../models/studentQuiz.model.js");
const Module = require("../models/module.model.js");
const Teacher = require("../models/teacher.model.js");
const {
	checkQuizTiming,
	parseDuration,
	MAX_DURATION_MINUTES,
} = require("../utils/quizTiming.js");

const createQuiz = asyncHandler(async (req, res, next) => {
	const { quizName, moduleId } = req.body;
	const { duration, endTime } = req.body;
	const timingError = checkQuizTiming({ duration, endTime });
	if (timingError) {
		return next(new ApiError(timingError, 400));
	}
	// The quiz and its student rows are created together or not at all
	await withTransaction(async (conn) => {
		const quiz = new Quiz(quizName, req.user.id, moduleId, new Date(endTime), Number(duration));
		const [done] = await quiz.save(conn);
		const [result] = await module_cohorte_association.getStudentIds(moduleId);
		const ids = result.map((item) => item.id).filter((id) => id !== null);
		for (const id of ids) {
			await new quizStudentModel(id, done.insertId).save(conn);
		}
	});

	res.status(201).json({ message: "Quiz created successfully" });
});

const editQuiz = asyncHandler(async (req, res, next) => {
	const { quizId } = req.params;
	const { quizName, timeEnd } = req.body;
	const hasDuration = req.body.duration !== undefined && req.body.duration !== "";
	const [[quiz]] = await Quiz.findById(quizId);
	if (!quiz) {
		return next(new ApiError(`No Quiz for this id ${quizId}`, 404));
	}
	const duration = hasDuration ? parseDuration(req.body.duration) : quiz.duration;
	if (hasDuration && duration === null) {
		return next(
			new ApiError(
				`Duration must be a whole number of minutes between 1 and ${MAX_DURATION_MINUTES}`,
				400
			)
		);
	}
	if (timeEnd) {
		// new deadline: must leave the full duration from now
		const timingError = checkQuizTiming({ duration, endTime: timeEnd });
		if (timingError) return next(new ApiError(timingError, 400));
	} else if (hasDuration && quiz.timeEnd) {
		// longer duration, same deadline: it must still fit (database clock)
		const [[{ fits }]] = await Quiz.endLeavesTime(quizId, duration);
		if (!fits) {
			return next(
				new ApiError(`The current end time leaves less than ${duration} minute(s)`, 400)
			);
		}
	}
	await Quiz.updateQuiz(
		quizId,
		quizName,
		hasDuration ? duration : null,
		timeEnd ? new Date(timeEnd) : null
	);
	return res.status(200).json({ message: "Quiz updated successfully" });
});
const deleteQuiz = asyncHandler(async (req, res, next) => {
	const [[document]] = await Quiz.findById(req.params.quizId);
	if (!document) {
		return next(new ApiError(`No Quiz for this id ${req.params.quizId}`, 404));
	}
	await Quiz.deleteById(req.params.quizId);
	res.status(204).send();
});
const getQuizById = asyncHandler(async (req, res, next) => {
	const [[document]] = await Quiz.findById(req.params.quizId);
	if (!document) {
		return next(new ApiError(`There is no Quiz For this Id`, 404));
	}
	res.status(200).json({ data: document });
});

const searchQuiz = asyncHandler(async (req, res, next) => {
	const { quizName, moduleId } = req.query;
	const { rows, meta } = await Quiz.search(
		// a teacher only lists the quizzes of the modules they work on
		{ name: quizName, moduleId, teacherId: req.role === "teacher" ? req.user.id : null },
		listOptions(req.query, Quiz.SORT_SPEC)
	);
	res.status(200).json({ data: rows, meta });
});
const fetchQuizByModule = asyncHandler(async (req, res, next) => {
	const { moduleId } = req.params;
	const [result] = await Module.findById(moduleId);
	if (!result.length) {
		return next(new ApiError(`There is no Module for this Id`, 404));
	}
	// a student sees the quizzes assigned to them, with their attempt state
	const [data] =
		req.role === "student"
			? await Quiz.findByIdModuleForStudent(moduleId, req.user.id)
			: await Quiz.findByIdModule(moduleId);
	res.status(200).json({ data });
});
const fetchQuizByTeacher = asyncHandler(async (req, res, next) => {
	const { teacherId } = req.params;
	const [[teacher]] = await Teacher.findById(teacherId);
	if (!teacher) {
		return next(new ApiError(`There is no Teacher for this Id`, 404));
	}
	const [data] = await Quiz.findByIdTeacher(teacherId);
	res.status(200).json({ data });
});
const getStudentQuiz = asyncHandler(async (req, res) => {
	const [result] = await Quiz.getStudentQuiz(req.user.id);
	res.status(200).json({ data: result });
});
module.exports = {
	createQuiz,
	deleteQuiz,
	editQuiz,
	getQuizById,
	fetchQuizByModule,
	fetchQuizByTeacher,
	searchQuiz,
	getStudentQuiz,
};
