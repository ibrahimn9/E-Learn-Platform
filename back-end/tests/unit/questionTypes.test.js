const { checkOptions, normalizeAnswer } = require("../../utils/questionTypes");

const opts = (...pairs) => pairs.map(([text, isCorrect]) => ({ text, isCorrect }));

describe("checkOptions", () => {
	test("several right options", () => {
		expect(checkOptions("multiple", opts([" A ", true], ["B", "true"], ["C", 0]))).toEqual({
			options: opts(["A", true], ["B", true], ["C", false]),
		});
		expect(checkOptions("multiple", opts(["A", false], ["B", false]))).toEqual({
			error: "At least one option must be correct",
		});
		expect(checkOptions("multiple", opts(["A", true]))).toEqual({ error: "Give between 2 and 10 options" });
	});

	test("exactly one right option", () => {
		expect(checkOptions("single", opts(["A", true], ["B", false]))).toHaveProperty("options");
		expect(checkOptions("single", opts(["A", true], ["B", true]))).toEqual({
			error: "Exactly one option must be correct",
		});
	});

	test("true or false, whatever the case and order of the options", () => {
		expect(checkOptions("true_false", opts(["false", true], ["TRUE", false]))).toEqual({
			options: opts(["True", false], ["False", true]),
		});
		expect(checkOptions("true_false", opts(["Yes", true], ["No", false]))).toEqual({
			error: 'A true or false question has the two options "True" and "False"',
		});
		expect(checkOptions("true_false", opts(["True", true], ["False", true]))).toEqual({
			error: "Either True or False must be correct",
		});
	});

	test("short answers: every accepted answer is correct", () => {
		expect(checkOptions("short_answer", [{ text: "Paris" }, { text: "paris, france", isCorrect: false }])).toEqual({
			options: opts(["Paris", true], ["paris, france", true]),
		});
		expect(checkOptions("short_answer", [])).toEqual({ error: "Give between 1 and 10 accepted answers" });
		expect(checkOptions("short_answer", [{ text: " " }])).toEqual({ error: "Every accepted answer needs a text" });
		expect(checkOptions("short_answer", [{ text: "x".repeat(256) }])).toEqual({
			error: "An accepted answer must be at most 255 characters",
		});
	});

	test("shape errors", () => {
		expect(checkOptions("essay", [])).toEqual({ error: "type must be one of multiple, single, true_false, short_answer" });
		expect(checkOptions("multiple", "A,B")).toEqual({ error: "options must be a list" });
		expect(checkOptions("multiple", [{ text: "A" }, { text: "B", isCorrect: true }])).toEqual({
			error: "isCorrect must be true or false on every option",
		});
	});
});

test("normalizeAnswer", () => {
	expect(normalizeAnswer("  Élan   Vital ")).toBe("elan vital");
	expect(normalizeAnswer(null)).toBe("");
});
