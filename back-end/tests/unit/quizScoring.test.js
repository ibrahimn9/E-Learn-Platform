const { isCorrectAnswer } = require("../../utils/quizScoring");

describe("isCorrectAnswer", () => {
	test("exact set of right options is correct, in any order", () => {
		expect(isCorrectAnswer([1, 3], [3, 1])).toBe(true);
	});

	test("ids sent as strings are accepted", () => {
		expect(isCorrectAnswer([1, 3], ["1", "3"])).toBe(true);
	});

	test("a missing right option is wrong", () => {
		expect(isCorrectAnswer([1, 3], [1])).toBe(false);
	});

	test("an extra option is wrong (no partial credit for guessing everything)", () => {
		expect(isCorrectAnswer([1, 3], [1, 2, 3])).toBe(false);
	});

	test("duplicates do not change the answer", () => {
		expect(isCorrectAnswer([1, 3], [1, 1, 3])).toBe(true);
	});

	test("non-array or garbage input never counts as correct", () => {
		expect(isCorrectAnswer([1], null)).toBe(false);
		expect(isCorrectAnswer([1], "1")).toBe(false);
		expect(isCorrectAnswer([1], [{}, "x", 1.5])).toBe(false);
	});

	test("a question without right options expects an empty answer", () => {
		expect(isCorrectAnswer([], [])).toBe(true);
		expect(isCorrectAnswer([], [4])).toBe(false);
	});
});

const { isAcceptedAnswer, isQuestionAnswered } = require("../../utils/quizScoring");

describe("short answers", () => {
  test.each([
    ["Paris", true],
    ["  paris ", true],
    ["PARIS", true],
    ["Pàris", true],
    ["New   York", true],
    ["Lyon", false],
    ["", false],
    [undefined, false],
  ])("%p is accepted: %p", (answer, expected) => {
    expect(isAcceptedAnswer(["Paris", "New York"], answer)).toBe(expected);
  });
});

describe("isQuestionAnswered", () => {
  const right = [{ id: 5, optionText: "Paris" }];
  test("a short answer is compared by text, options are ignored", () => {
    expect(isQuestionAnswered({ type: "short_answer" }, right, { answer: "paris" })).toBe(true);
    expect(isQuestionAnswered({ type: "short_answer" }, right, { userOptions: [5] })).toBe(false);
  });
  test("other types by the options chosen", () => {
    expect(isQuestionAnswered({ type: "single" }, right, { userOptions: [5] })).toBe(true);
    expect(isQuestionAnswered({ type: "true_false" }, right, { userOptions: [6] })).toBe(false);
    expect(isQuestionAnswered({ type: "multiple" }, right, undefined)).toBe(false);
  });
});
