const { averageOf, gradebookCsv, gradebookFileName } = require("../../services/gradebookService");

describe("averageOf", () => {
	test("brings every mark to 20 and averages them", () => {
		// 8/10 -> 16, 15/20 -> 15
		expect(averageOf([{ value: 8, outOf: 10 }, { value: 15, outOf: 20 }])).toBe(15.5);
	});

	test("leaves out what was not taken or graded", () => {
		expect(averageOf([{ value: null, outOf: 10 }, { value: 12, outOf: 20 }])).toBe(12);
		expect(averageOf([{ value: null, outOf: 10 }])).toBeNull();
		expect(averageOf([])).toBeNull();
	});

	test("ignores a quiz without points", () => {
		expect(averageOf([{ value: 0, outOf: 0 }, { value: 10, outOf: 20 }])).toBe(10);
	});

	test("rounds to two decimals", () => {
		expect(averageOf([{ value: 1, outOf: 3 }])).toBe(6.67);
	});
});

describe("gradebookCsv", () => {
	const book = {
		module: { id: 1, name: "Databases" },
		quizzes: [{ id: 3, name: "SQL basics", total: 10 }],
		assignments: [{ id: 5, name: "ER model", maxGrade: 20 }],
		students: [
			{
				id: 9,
				fullName: "Sam Student",
				email: "sam@test.local",
				groupNumber: 1,
				quizzes: { 3: 8 },
				assignments: { 5: null },
				average: 16,
			},
		],
	};

	test("one column per quiz and assignment, empty when there is no mark", () => {
		const lines = gradebookCsv(book).replace(/^\uFEFF/, "").split("\r\n");
		expect(lines[0]).toBe(
			"Student,Email,Group,Quiz: SQL basics (/10),Assignment: ER model (/20),Average (/20)"
		);
		expect(lines[1]).toBe("Sam Student,sam@test.local,1,8,,16");
	});
});

describe("gradebookFileName", () => {
	test.each([
		["Software Engineering", "gradebook-software-engineering.csv"],
		["Génie logiciel / S1", "gradebook-genie-logiciel-s1.csv"],
		["قواعد البيانات", "gradebook-module.csv"],
	])("%p gives %p", (name, file) => {
		expect(gradebookFileName(name)).toBe(file);
	});
});
