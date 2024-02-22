const { weeklyActivity, weekStart } = require("../../services/statsService");

describe("weekStart", () => {
	test("is the Monday of the week, at midnight UTC", () => {
		expect(weekStart(new Date("2024-02-22T15:30:00Z")).toISOString()).toBe("2024-02-19T00:00:00.000Z");
		expect(weekStart(new Date("2024-02-19T00:00:00Z")).toISOString()).toBe("2024-02-19T00:00:00.000Z");
		// Sunday belongs to the week that started the Monday before
		expect(weekStart(new Date("2024-02-25T23:59:00Z")).toISOString()).toBe("2024-02-19T00:00:00.000Z");
	});
});

describe("weeklyActivity", () => {
	const now = new Date("2024-02-22T12:00:00Z");

	test("gives every week, oldest first, with zeros when nothing happened", () => {
		const weeks = weeklyActivity([], now, 3);
		expect(weeks).toEqual([
			{ week: "2024-02-05", quizzes: 0, submissions: 0 },
			{ week: "2024-02-12", quizzes: 0, submissions: 0 },
			{ week: "2024-02-19", quizzes: 0, submissions: 0 },
		]);
	});

	test("sums the days of each week and ignores older ones", () => {
		const weeks = weeklyActivity(
			[
				{ day: "2024-01-29", quizzes: 9, submissions: 9 },
				{ day: "2024-02-12", quizzes: 2, submissions: 1 },
				{ day: "2024-02-18", quizzes: "1", submissions: "0" },
				{ day: "2024-02-22", quizzes: 0, submissions: 3 },
			],
			now,
			3
		);
		expect(weeks).toEqual([
			{ week: "2024-02-05", quizzes: 0, submissions: 0 },
			{ week: "2024-02-12", quizzes: 3, submissions: 1 },
			{ week: "2024-02-19", quizzes: 0, submissions: 3 },
		]);
	});
});
