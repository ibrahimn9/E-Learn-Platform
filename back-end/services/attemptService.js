/**
 * Taking a quiz: the attempt rules, the server-side timer, shuffling,
 * scoring, the results and the review of the answers.
 */
const Quiz = require("../models/quiz.model");
const Question = require("../models/question.model");
const Option = require("../models/option.model");
const Result = require("../models/result.model");
const StudentQuiz = require("../models/studentQuiz.model");
const QuizAnswer = require("../models/quizAnswer.model");
const groupBy = require("../utils/groupBy");
const ApiError = require("../utils/ApiError");
const withTransaction = require("../utils/transaction");
const { isQuestionAnswered } = require("../utils/quizScoring");
const { questionsOfQuiz } = require("./questionService");
const { seededShuffle, seededPermutation } = require("../utils/seededShuffle");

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
 * The order a student sees: questions and options shuffled when the quiz
 * asks for it, the same way each time this student opens it. True or
 * false keeps its order.
 */
const shuffleFor = (quiz, studentId, questions) => {
	const seed = `${quiz.id}:${studentId}`;
	const ordered = quiz.shuffleQuestions ? seededShuffle(questions, `${seed}:questions`) : questions;
	if (!quiz.shuffleOptions) return ordered;
	for (const question of ordered) {
		if (question.type === "true_false" || question.type === "short_answer") continue;
		const order = seededPermutation(question.options.length, `${seed}:options:${question.id}`);
		question.options = order.map((i) => question.options[i]);
		question.optionsIds = order.map((i) => question.optionsIds[i]);
	}
	return ordered;
};

/**
 * The questions to answer, without the correct options. A student opening
 * the quiz starts their attempt; reopening it resumes the same countdown
 * and the same order. A teacher previews the quiz without timer or shuffle.
 * @returns {Promise<{ questions: object[], scoreTotal: number, secondsLeft: number|null }>}
 */
const startAttempt = async (quizId, user, role) => {
	let secondsLeft = null;
	if (role === "student") {
		await assertAttemptAllowed(quizId, user.id);
		await StudentQuiz.markStarted(quizId, user.id);
		[[{ secondsLeft }]] = await StudentQuiz.secondsLeft(quizId, user.id);
	}
	const result = await questionsOfQuiz(quizId, { showAnswers: false });
	const { scoreTotal } = result;
	let { questions } = result;
	for (const question of questions) {
		// the accepted answers of a short answer are not shown, they are typed
		if (question.type === "short_answer") {
			question.options = [];
			question.optionsIds = [];
		} else {
			question.options = question.options.map((option) => option.optionText);
		}
	}
	if (role === "student") {
		const [[quiz]] = await Quiz.findById(quizId);
		questions = shuffleFor(quiz, user.id, questions);
	}
	return { questions, scoreTotal, secondsLeft };
};

/**
 * Scores the responses, question by question: a question counts when
 * exactly its right options are picked, or, for a short answer, when the
 * text matches an accepted one. Questions left out are kept as unanswered.
 * @returns {Promise<{ score: number, answers: object[] }>}
 */
const scoreResponses = async (quizId, responses) => {
	const [questions] = await Question.getQuestionsIdsAndNote(quizId);
	if (!questions.length) throw new ApiError("This quiz has no questions to answer", 400);
	const [rightOptions] = await Option.getRightOptionsOfQuiz(quizId);
	const rightByQuestion = groupBy(rightOptions, "questionId");
	let score = 0;
	const answers = questions.map((question) => {
		const response = responses.find((r) => Number(r.questionId) === question.id);
		const isCorrect = isQuestionAnswered(question, rightByQuestion.get(question.id) || [], response);
		const points = isCorrect ? question.note : 0;
		score += points;
		const shortAnswer = question.type === "short_answer";
		return {
			questionId: question.id,
			optionIds: !shortAnswer && response ? [...new Set((response.userOptions || []).map(Number))] : null,
			answerText: shortAnswer && response?.answer ? String(response.answer).trim() || null : null,
			isCorrect,
			points,
		};
	});
	return { score, answers };
};

/**
 * Scores and saves a student's answers, and closes the attempt, once.
 * @returns {Promise<{ score: number, total: number }>}
 */
const submitAnswers = async (quizId, studentId, responses = []) => {
	await assertAttemptAllowed(quizId, studentId, { submitting: true });
	const { score, answers } = await scoreResponses(quizId, Array.isArray(responses) ? responses : []);
	try {
		await withTransaction(async (conn) => {
			const [closed] = await StudentQuiz.markSubmitted(quizId, studentId, conn);
			// a parallel request closed it first
			if (closed.affectedRows === 0) throw new ApiError(ALREADY_SUBMITTED, 409);
			await new Result(quizId, studentId, score).save(conn);
			await QuizAnswer.saveAll(quizId, studentId, answers, conn);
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

/** A student may review once the quiz allows it: after the deadline, or after submitting one without a deadline. */
const assertReviewAllowed = async (quizId, studentId) => {
	const [[state]] = await Quiz.reviewState(quizId, studentId);
	if (!state) throw new ApiError("There is no quiz for this id", 404);
	if (!state.assigned) throw new ApiError("This quiz is not assigned to you", 403);
	if (!state.reviewAfterDeadline) throw new ApiError("The review of this quiz is turned off", 403);
	if (state.timeEnd ? !state.deadlinePassed : !state.quizTaken) {
		const error = new ApiError("The answers can be reviewed once the deadline has passed", 403);
		error.details = { availableAt: state.timeEnd };
		throw error;
	}
};

/**
 * A student's answers next to the right ones, question by question, in the
 * quiz's own order. Students see their own once the review is open;
 * teachers and admins see any student's at any time.
 */
const reviewOf = async (quizId, studentId, { asTeacher = false } = {}) => {
	if (!asTeacher) await assertReviewAllowed(quizId, studentId);
	const [[quiz]] = await Quiz.findById(quizId);
	if (!quiz) throw new ApiError("There is no quiz for this id", 404);
	const { questions, scoreTotal } = await questionsOfQuiz(quizId, { showAnswers: true });
	const [answerRows] = await QuizAnswer.ofStudent(quizId, studentId);
	const answerOf = new Map(answerRows.map((row) => [row.questionId, row]));
	const [[result]] = await Result.ofStudent(quizId, studentId);

	return {
		quiz: { id: quiz.id, name: quiz.quizName, timeEnd: quiz.timeEnd },
		submitted: Boolean(result),
		score: result ? result.score : null,
		total: scoreTotal,
		questions: questions.map((question) => {
			const answer = answerOf.get(question.id);
			const chosen = new Set(answer?.optionIds ?? []);
			const shortAnswer = question.type === "short_answer";
			return {
				id: question.id,
				type: question.type,
				questionText: question.questionText,
				note: question.note,
				options: shortAnswer
					? []
					: question.options.map((option) => ({
							id: option.id,
							optionText: option.optionText,
							isCorrect: Boolean(option.isCorrect),
							chosen: chosen.has(option.id),
						})),
				acceptedAnswers: shortAnswer ? question.options.map((option) => option.optionText) : undefined,
				answer: shortAnswer ? answer?.answerText ?? null : undefined,
				answered: Boolean(answer && (answer.answerText || chosen.size)),
				isCorrect: Boolean(answer?.isCorrect),
				points: answer ? answer.points : 0,
			};
		}),
	};
};

module.exports = {
	assertAttemptAllowed,
	startAttempt,
	submitAnswers,
	resultsOfStudent,
	resultsOfQuiz,
	reviewOf,
	shuffleFor,
};
