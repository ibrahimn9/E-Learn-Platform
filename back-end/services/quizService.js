/** Quizzes: creation, deadlines and durations, and the quiz lists. */
const Quiz = require("../models/quiz.model");
const Module = require("../models/module.model");
const Teacher = require("../models/teacher.model");
const ModuleCohort = require("../models/moduleCohort.model");
const StudentQuiz = require("../models/studentQuiz.model");
const ApiError = require("../utils/ApiError");
const withTransaction = require("../utils/transaction");
const { checkQuizTiming, parseDuration, MAX_DURATION_MINUTES } = require("../utils/quizTiming");
const notifications = require("./notificationService");

/** The quiz with this id. 404 when there is none. */
const getQuiz = async (id) => {
	const [[quiz]] = await Quiz.findById(id);
	if (!quiz) throw new ApiError(`No quiz for this id ${id}`, 404);
	return quiz;
};

/**
 * Creates a quiz and assigns it to every student of the module's cohorts,
 * in one transaction, then notifies them.
 */
const createQuiz = async (
	{ quizName, moduleId, duration, endTime, shuffleQuestions, shuffleOptions, reviewAfterDeadline },
	teacherId
) => {
	const timingError = checkQuizTiming({ duration, endTime });
	if (timingError) throw new ApiError(timingError, 400);
	const [students] = await ModuleCohort.getStudentIds(moduleId);
	const id = await withTransaction(async (conn) => {
		const quiz = new Quiz(quizName, teacherId, moduleId, new Date(endTime), Number(duration), {
			shuffleQuestions,
			shuffleOptions,
			reviewAfterDeadline,
		});
		const [{ insertId: quizId }] = await quiz.save(conn);
		for (const { id: studentId } of students) {
			await new StudentQuiz(studentId, quizId).save(conn);
		}
		return quizId;
	});
	await notifications.quizCreated({ quizName, moduleId, timeEnd: endTime, duration: Number(duration) });
	return id;
};

/**
 * Changes the name, the duration, the deadline or the settings. The
 * deadline must always leave the whole duration from now.
 */
const updateQuiz = async (
	id,
	{ quizName, duration: rawDuration, timeEnd, shuffleQuestions, shuffleOptions, reviewAfterDeadline }
) => {
	const quiz = await getQuiz(id);
	const hasDuration = rawDuration !== undefined && rawDuration !== "";
	const duration = hasDuration ? parseDuration(rawDuration) : quiz.duration;
	if (hasDuration && duration === null) {
		throw new ApiError(
			`Duration must be a whole number of minutes between 1 and ${MAX_DURATION_MINUTES}`,
			400
		);
	}
	if (timeEnd) {
		const timingError = checkQuizTiming({ duration, endTime: timeEnd });
		if (timingError) throw new ApiError(timingError, 400);
	} else if (hasDuration && quiz.timeEnd) {
		// longer duration, same deadline: it must still fit (database clock)
		const [[{ fits }]] = await Quiz.endLeavesTime(id, duration);
		if (!fits) {
			throw new ApiError(`The current end time leaves less than ${duration} minute(s)`, 400);
		}
	}
	await Quiz.updateQuiz(id, {
		quizName,
		duration: hasDuration ? duration : null,
		endTime: timeEnd ? new Date(timeEnd) : null,
		shuffleQuestions,
		shuffleOptions,
		reviewAfterDeadline,
	});
};

/** Questions, options, attempts and results go with it (FK cascade). */
const deleteQuiz = async (id) => {
	await getQuiz(id);
	await Quiz.deleteById(id);
};

/**
 * Quizzes by name and module; a teacher only sees their modules' quizzes.
 * @param {Record<string, any>} filters  query string fields (validated by the route)
 */
const searchQuizzes = ({ quizName, moduleId }, listOptions, user, role) =>
	Quiz.search(
		{ name: quizName, moduleId, teacherId: role === "teacher" ? user.id : null },
		listOptions
	);

/** The quizzes of a module; a student only sees theirs, with their attempt state. */
const quizzesOfModule = async (moduleId, user, role) => {
	const [[module]] = await Module.findById(moduleId);
	if (!module) throw new ApiError("There is no module for this id", 404);
	const [rows] =
		role === "student"
			? await Quiz.findByIdModuleForStudent(moduleId, user.id)
			: await Quiz.findByIdModule(moduleId);
	return rows;
};

/** The quizzes a teacher created. 404 when the teacher does not exist. */
const quizzesOfTeacher = async (teacherId) => {
	const [[teacher]] = await Teacher.findById(teacherId);
	if (!teacher) throw new ApiError("There is no teacher for this id", 404);
	const [rows] = await Quiz.findByIdTeacher(teacherId);
	return rows;
};

/** Every quiz assigned to the student. */
const quizzesOfStudent = async (studentId) => {
	const [rows] = await Quiz.getStudentQuiz(studentId);
	return rows;
};

module.exports = {
	getQuiz,
	createQuiz,
	updateQuiz,
	deleteQuiz,
	searchQuizzes,
	quizzesOfModule,
	quizzesOfTeacher,
	quizzesOfStudent,
};
