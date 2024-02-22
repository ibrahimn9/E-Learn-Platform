/**
 * The kinds of quiz question and what their options must look like.
 * Accepted answers of a short-answer question are stored as its (correct)
 * options, so every kind is scored from the same two tables.
 */

/** @typedef {"multiple" | "single" | "true_false" | "short_answer"} QuestionType */

/** @type {string[]} */
const QUESTION_TYPES = ["multiple", "single", "true_false", "short_answer"];
const DEFAULT_TYPE = "multiple";
const MAX_OPTIONS = 10;
const MAX_OPTION_LENGTH = 1000;
const MAX_ANSWER_LENGTH = 255;

const TRUTHY = [true, 1, "true"];
const BOOLEANS = [true, false, 0, 1, "true", "false"];

/**
 * Checks the options of a question of `type` and returns them cleaned up
 * ({ text, isCorrect }), or the message of the first problem.
 * @param {string} type
 * @param {unknown} options
 * @returns {{ options: { text: string, isCorrect: boolean }[] } | { error: string }}
 */
const checkOptions = (type, options) => {
	if (!QUESTION_TYPES.includes(type)) return { error: `type must be one of ${QUESTION_TYPES.join(", ")}` };
	if (!Array.isArray(options)) return { error: "options must be a list" };
	for (const option of options) {
		if (!option || typeof option.text !== "string" || !option.text.trim()) {
			return { error: type === "short_answer" ? "Every accepted answer needs a text" : "Every option needs a text" };
		}
		if (option.text.length > MAX_OPTION_LENGTH) {
			return { error: `An option text must be at most ${MAX_OPTION_LENGTH} characters` };
		}
		if (type !== "short_answer" && !BOOLEANS.includes(option.isCorrect)) {
			return { error: "isCorrect must be true or false on every option" };
		}
	}
	const cleaned = options.map((option) => ({
		text: option.text.trim(),
		isCorrect: type === "short_answer" || TRUTHY.includes(option.isCorrect),
	}));
	const correct = cleaned.filter((option) => option.isCorrect).length;

	if (type === "short_answer") {
		if (cleaned.length < 1 || cleaned.length > MAX_OPTIONS) {
			return { error: `Give between 1 and ${MAX_OPTIONS} accepted answers` };
		}
		if (cleaned.some((option) => option.text.length > MAX_ANSWER_LENGTH)) {
			return { error: `An accepted answer must be at most ${MAX_ANSWER_LENGTH} characters` };
		}
		return { options: cleaned };
	}
	if (type === "true_false") {
		const texts = cleaned.map((option) => option.text.toLowerCase()).sort();
		if (cleaned.length !== 2 || texts[0] !== "false" || texts[1] !== "true") {
			return { error: 'A true or false question has the two options "True" and "False"' };
		}
		if (correct !== 1) return { error: "Either True or False must be correct" };
		const trueIsCorrect = cleaned.find((option) => option.text.toLowerCase() === "true").isCorrect;
		return {
			options: [
				{ text: "True", isCorrect: trueIsCorrect },
				{ text: "False", isCorrect: !trueIsCorrect },
			],
		};
	}
	if (cleaned.length < 2 || cleaned.length > MAX_OPTIONS) {
		return { error: `Give between 2 and ${MAX_OPTIONS} options` };
	}
	if (correct === 0) return { error: "At least one option must be correct" };
	if (type === "single" && correct !== 1) return { error: "Exactly one option must be correct" };
	return { options: cleaned };
};

/** Lower case, accents and extra spaces removed: how short answers are compared. */
const normalizeAnswer = (text) =>
	String(text ?? "")
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/\s+/g, " ")
		.trim();

module.exports = {
	QUESTION_TYPES,
	DEFAULT_TYPE,
	MAX_OPTIONS,
	MAX_ANSWER_LENGTH,
	checkOptions,
	normalizeAnswer,
};
