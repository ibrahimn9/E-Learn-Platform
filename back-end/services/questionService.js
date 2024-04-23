/** Quiz questions and their options. */
const Question = require("../models/question.model");
const Option = require("../models/option.model");
const groupBy = require("../utils/groupBy");
const ApiError = require("../utils/ApiError");
const withTransaction = require("../utils/transaction");
const { getQuiz } = require("./quizService");
const { DEFAULT_TYPE, checkOptions } = require("../utils/questionTypes");
const { containsPattern } = require("../utils/sqlLike");
const { assertModuleAccess } = require("./accessService");

/** How many questions the bank lists at most. */
const BANK_LIMIT = 200;

/** Copy of `object` without `key`. */
const omit = (object, key) => {
	const copy = { ...object };
	delete copy[key];
	return copy;
};

/** Points of a question when the teacher gives none (the column's default). */
const DEFAULT_POINTS = 1;

/** Options checked against the question's type, or a 400 on the options field. */
const validOptions = (type, options) => {
	const checked = checkOptions(type, options);
	if ("error" in checked) {
		const error = new ApiError(checked.error, 400);
		error.details = { errors: [{ field: "options", message: checked.error }] };
		throw error;
	}
	return checked.options;
};

/** Inserts one question and its options with the transaction's connection. */
const insertQuestion = async (conn, quizId, { text, note, type = DEFAULT_TYPE, options = [] }) => {
	// the validator lets an empty value through: it means "default points", not 0
	const points = note === undefined || note === null || note === "" ? DEFAULT_POINTS : note;
	const [{ insertId: questionId }] = await new Question(quizId, text, points, type).save(conn);
	for (const option of options) {
		await new Option(questionId, option.isCorrect, option.text).save(conn);
	}
};

/**
 * Adds a question and its options to a quiz in one transaction. 404 when the quiz does not exist.
 */
const addQuestion = async (quizId, { questionText, note, type = DEFAULT_TYPE, options }) => {
	await getQuiz(quizId);
	await withTransaction((conn) =>
		insertQuestion(conn, quizId, { text: questionText, note, type, options: validOptions(type, options) })
	);
};

/** All questions or none. options[i] are the options of questions[i]. */
const addQuestions = async (quizId, { questions, options = [] }) => {
	await getQuiz(quizId);
	await withTransaction(async (conn) => {
		for (const [index, question] of questions.entries()) {
			const type = question.type ?? DEFAULT_TYPE;
			await insertQuestion(conn, quizId, { ...question, type, options: validOptions(type, options[index] || []) });
		}
	});
};

/** The question with this id. 404 when there is none. */
const getQuestion = async (id) => {
	const [[question]] = await Question.findById(id);
	if (!question) throw new ApiError(`No question for this id ${id}`, 404);
	return question;
};

/**
 * Updates the text, the points and the type; a list of options replaces
 * all the old ones. A new type needs options that suit it.
 */
const updateQuestion = async (id, { note, questionText, type, options }) => {
	const question = await getQuestion(id);
	const newType = type ?? question.type;
	if (type && type !== question.type && !options) {
		const message = "Give the options of the new type of question";
		const error = new ApiError(message, 400);
		error.details = { errors: [{ field: "options", message }] };
		throw error;
	}
	const newOptions = options ? validOptions(newType, options) : null;
	await withTransaction(async (conn) => {
		if (newOptions) {
			await Option.deleteByQuestionId(id, conn);
			for (const option of newOptions) {
				await new Option(id, option.isCorrect, option.text).save(conn);
			}
		}
		await Question.updateQuestion(id, { note, text: questionText, type: type ?? null }, conn);
	});
};

/** The options go with it (ON DELETE CASCADE). */
const deleteQuestion = async (id) => {
	await getQuestion(id);
	await Question.deleteById(id);
};

/**
 * The questions of a quiz with their options, in two queries, and the
 * total score. Only teachers see which options are correct.
 */
const questionsOfQuiz = async (quizId, { showAnswers }) => {
	const [questions] = await Question.findQuestionsByQuiz(quizId);
	const [optionRows] = await Question.findOptionsForQuestions(questions.map((q) => q.id));
	const optionsByQuestion = groupBy(optionRows, "questionId");
	let scoreTotal = 0;
	for (const question of questions) {
		scoreTotal += question.note;
		const options = (optionsByQuestion.get(question.id) || []).map((o) => omit(o, "questionId"));
		question.options = showAnswers ? options : options.map((o) => omit(o, "isCorrect"));
		question.optionsIds = options.map((option) => option.id);
	}
	return { questions, scoreTotal };
};

/** The options of `questions`, with their answers, attached to each question. */
const withOptions = async (questions) => {
	const [optionRows] = await Question.findOptionsForQuestions(questions.map((q) => q.id));
	const optionsByQuestion = groupBy(optionRows, "questionId");
	return questions.map((question) => ({
		...question,
		options: (optionsByQuestion.get(question.id) || []).map((o) => omit(o, "questionId")),
	}));
};

/**
 * The question bank of a module: the questions of all its quizzes, newest
 * quiz first, to reuse in another quiz.
 */
const bankOfModule = async (moduleId, { search = undefined } = {}) => {
	const [questions] = await Question.bankOfModule(moduleId, containsPattern(search), BANK_LIMIT);
	return withOptions(questions);
};

/**
 * Copies questions (and their options) into a quiz, all or none. The
 * teacher needs access to the module of every question copied.
 * @returns {Promise<number>} how many were copied
 */
const importQuestions = async (quizId, questionIds, user, role) => {
	await getQuiz(quizId);
	const ids = [...new Set(questionIds.map(Number))];
	const [found] = await Question.findWithModule(ids);
	if (found.length !== ids.length) {
		const missing = ids.filter((id) => !found.some((q) => q.id === id));
		throw new ApiError(`No question for the id(s) ${missing.join(", ")}`, 404);
	}
	for (const moduleId of new Set(found.map((q) => q.moduleId))) {
		await assertModuleAccess(user, role, moduleId, "You can only copy questions from your modules");
	}
	const questions = await withOptions(found);
	await withTransaction(async (conn) => {
		for (const question of questions) {
			await insertQuestion(conn, quizId, {
				text: question.questionText,
				note: question.note,
				type: question.type,
				options: question.options.map((o) => ({ text: o.optionText, isCorrect: Boolean(o.isCorrect) })),
			});
		}
	});
	return questions.length;
};

module.exports = {
	addQuestion,
	addQuestions,
	updateQuestion,
	deleteQuestion,
	questionsOfQuiz,
	bankOfModule,
	importQuestions,
	BANK_LIMIT,
};
