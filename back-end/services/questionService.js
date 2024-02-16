/** Quiz questions and their options. */
const Question = require("../models/question.model");
const Option = require("../models/option.model");
const groupBy = require("../utils/groupBy");
const ApiError = require("../utils/ApiError");
const withTransaction = require("../utils/transaction");
const { getQuiz } = require("./quizService");

/** Copy of `object` without `key`. */
const omit = (object, key) => {
	const copy = { ...object };
	delete copy[key];
	return copy;
};

/** Points of a question when the teacher gives none (the column's default). */
const DEFAULT_POINTS = 1;

/** Inserts one question and its options with the transaction's connection. */
const insertQuestion = async (conn, quizId, { text, note, options = [] }) => {
	// the validator lets an empty value through: it means "default points", not 0
	const points = note === undefined || note === null || note === "" ? DEFAULT_POINTS : note;
	const [{ insertId: questionId }] = await new Question(quizId, text, points).save(conn);
	for (const option of options) {
		await new Option(questionId, option.isCorrect, option.text).save(conn);
	}
};

const addQuestion = async (quizId, { questionText, note, options }) => {
	await getQuiz(quizId);
	await withTransaction((conn) => insertQuestion(conn, quizId, { text: questionText, note, options }));
};

/** All questions or none. options[i] are the options of questions[i]. */
const addQuestions = async (quizId, { questions, options = [] }) => {
	await getQuiz(quizId);
	await withTransaction(async (conn) => {
		for (const [index, question] of questions.entries()) {
			await insertQuestion(conn, quizId, { ...question, options: options[index] || [] });
		}
	});
};

const getQuestion = async (id) => {
	const [[question]] = await Question.findById(id);
	if (!question) throw new ApiError(`No question for this id ${id}`, 404);
	return question;
};

/** Updates the text and note; a list of options replaces all the old ones. */
const updateQuestion = async (id, { note, questionText, options }) => {
	await getQuestion(id);
	await withTransaction(async (conn) => {
		if (options) {
			await Option.deleteByQuestionId(id, conn);
			for (const option of options) {
				await new Option(id, option.isCorrect, option.text).save(conn);
			}
		}
		await Question.updateQuestion(id, note, questionText, conn);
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

module.exports = { addQuestion, addQuestions, updateQuestion, deleteQuestion, questionsOfQuiz };
