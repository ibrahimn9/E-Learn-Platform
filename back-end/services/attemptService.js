/**
 * Taking a quiz: the attempt rules, the server-side timer, scoring and
 * the results.
 */
const Quiz = require("../models/quiz.model");
const Question = require("../models/question.model");
const Option = require("../models/option.model");
const Result = require("../models/result.model");
const StudentQuiz = require("../models/studentQuiz.model");
const groupBy = require("../utils/groupBy");
const ApiError = require("../utils/ApiError");
const withTransaction = require("../utils/transaction");
const { isQuestionAnswered } = require("../utils/quizScoring");
const { questionsOfQuiz } = require("./questionService");

const ALREADY_SUBMITTED = "You already submitted this quiz";

/**
 * Checks that a student may open (or submit) a quiz right now: assigned,
 * open, before the deadline, within the time limit, not submitted yet.
 * @returns the attempt row
 */
const assertAttemptAllowed = async (quizId, studentId, { submitting = false } = {}) => {
	const [[attempt]] = await StudentQuiz.findAttempt(quizId, studentId);
	if (!attempt) throw new ApiError("There is no quiz for this id", 404);
	if (!attempt.attemptId) throw new ApiError("This quiz is not assigned to you", 403);
	if (attempt.quizTaken) throw new ApiError(ALREADY_SUBMITTED, 409);
	if (attempt.notOpenYet) throw new ApiError("This quiz is not open yet", 403);
	if (attempt.deadlinePassed) throw new ApiError("The deadline of this quiz has passed", 403);
	if (submitting && !attempt.startedAt) {
		throw new ApiError("Open the quiz before submitting it", 400);
	}
	if (attempt.timeUp) throw new ApiError("The time allowed for this quiz is over", 403);
	return attempt;
};

/**
 * The questions to answer, without the correct options. A student opening
 * the quiz starts their attempt; reopening it resumes the same countdown.
 * A teacher previews the quiz without any timer.
 * @returns {Promise<{ questions: object[], scoreTotal: number, secondsLeft: number|null }>}
 */
const startAttempt = async (quizId, user, role) => {
	let secondsLeft = null;
	if (role === "student") {
		await assertAttemptAllowed(quizId, user.id);
		await StudentQuiz.markStarted(quizId, user.id);
		[[{ secondsLeft }]] = await StudentQuiz.secondsLeft(quizId, user.id);
	}
	const { questions, scoreTotal } = await questionsOfQuiz(quizId, { showAnswers: false });
	for (const question of questions) {
		// the accepted answers of a short answer are not shown, they are typed
		if (question.type === "short_answer") {
			question.options = [];
			question.optionsIds = [];
		} else {
			question.options = question.options.map((option) => option.optionText);
		}
	}
	return { questions, scoreTotal, secondsLeft };
};

/**
 * Score of the responses: a question counts when exactly its right options
 * are picked, or, for a short answer, when the text matches an accepted one.
 */
const scoreResponses = async (quizId, responses) => {
	const [questions] = await Question.getQuestionsIdsAndNote(quizId);
	if (!questions.length) throw new ApiError("This quiz has no questions to answer", 400);
	const [rightOptions] = await Option.getRightOptionsOfQuiz(quizId);
	const rightByQuestion = groupBy(rightOptions, "questionId");
	let score = 0;
	for (const question of questions) {
		const response = responses.find((r) => Number(r.questionId) === question.id);
		if (isQuestionAnswered(question, rightByQuestion.get(question.id) || [], response)) {
			score += question.note;
		}
	}
	return score;
};

/**
 * Scores and saves a student's answers, and closes the attempt, once.
 * @returns {Promise<{ score: number, total: number }>}
 */
const submitAnswers = async (quizId, studentId, responses = []) => {
	await assertAttemptAllowed(quizId, studentId, { submitting: true });
	const score = await scoreResponses(quizId, Array.isArray(responses) ? responses : []);
	try {
		await withTransaction(async (conn) => {
			const [closed] = await StudentQuiz.markSubmitted(quizId, studentId, conn);
			// a parallel request closed it first
			if (closed.affectedRows === 0) throw new ApiError(ALREADY_SUBMITTED, 409);
			await new Result(quizId, studentId, score).save(conn);
		});
	} catch (err) {
		if (err.code === "ER_DUP_ENTRY") throw new ApiError(ALREADY_SUBMITTED, 409);
		throw err;
	}
	const [[{ scoreTotal }]] = await Quiz.getScoreTotal(quizId);
	return { score, total: scoreTotal };
};

/** A student's results for the quizzes of one module. */
const resultsOfStudent = async (moduleId, studentId) => {
	const [rows] = await Quiz.getStudentModuleResults(moduleId, studentId);
	return rows;
};

/** Every student's result for a quiz, best first. */
const resultsOfQuiz = async (quizId) => {
	const [rows] = await Result.getPassedStudents(quizId);
	return rows.map(({ studentId, fullName, email, groupNumber, score }) => ({
		studentId,
		fullName,
		email,
		groupNumber,
		score,
	}));
};

module.exports = { assertAttemptAllowed, startAttempt, submitAnswers, resultsOfStudent, resultsOfQuiz };
