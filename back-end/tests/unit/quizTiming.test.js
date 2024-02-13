const { checkQuizTiming, parseDuration, MAX_DURATION_MINUTES } = require("../../utils/quizTiming");

const NOW = Date.UTC(2024, 1, 12, 10, 0, 0);
const inMinutes = (m) => new Date(NOW + m * 60 * 1000).toISOString();

describe("parseDuration", () => {
	test.each([
		[1, 1],
		["30", 30],
		[MAX_DURATION_MINUTES, MAX_DURATION_MINUTES],
	])("accepts %p", (input, expected) => {
		expect(parseDuration(input)).toBe(expected);
	});

	test.each([0, -5, 1.5, "abc", null, undefined, MAX_DURATION_MINUTES + 1])("rejects %p", (input) => {
		expect(parseDuration(input)).toBeNull();
	});
});

describe("checkQuizTiming", () => {
	test("a deadline far enough in the future is valid", () => {
		expect(checkQuizTiming({ duration: 30, endTime: inMinutes(60), now: NOW })).toBeNull();
	});

	test("the deadline must leave room for the whole duration", () => {
		expect(checkQuizTiming({ duration: 30, endTime: inMinutes(10), now: NOW })).toMatch(/at least 30/);
	});

	test("a deadline exactly one duration away is accepted", () => {
		expect(checkQuizTiming({ duration: 30, endTime: inMinutes(30), now: NOW })).toBeNull();
	});

	test("an invalid date is reported", () => {
		expect(checkQuizTiming({ duration: 30, endTime: "not a date", now: NOW })).toMatch(/valid date/);
	});

	test("an invalid duration is reported before the date", () => {
		expect(checkQuizTiming({ duration: 0, endTime: "not a date", now: NOW })).toMatch(/Duration/);
	});
});
