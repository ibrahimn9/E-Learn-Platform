/**
 * The gradebook of a module: every student of its cohorts with their quiz
 * scores and assignment grades, and an average out of 20.
 */
const Gradebook = require("../models/gradebook.model");
const Module = require("../models/module.model");
const ApiError = require("../utils/ApiError");
const { toCsv } = require("../utils/csv");

/** Averages are given on this scale, the one of the school's report cards. */
const AVERAGE_SCALE = 20;

/** Rounds a number to two decimals. */
const round2 = (value) => Math.round(value * 100) / 100;

/**
 * The average of the marks a student has, each brought to AVERAGE_SCALE:
 * a quiz not taken or an assignment not graded yet does not count. null
 * when there is none.
 */
const averageOf = (marks) => {
	const scaled = marks
		.filter(({ value, outOf }) => value !== null && value !== undefined && outOf > 0)
		.map(({ value, outOf }) => (value / outOf) * AVERAGE_SCALE);
	if (!scaled.length) return null;
	return round2(scaled.reduce((sum, value) => sum + value, 0) / scaled.length);
};

/**
 * @returns {Promise<{
 *   module: { id: number, name: string },
 *   quizzes: { id: number, name: string, total: number }[],
 *   assignments: { id: number, name: string, maxGrade: number }[],
 *   students: { id: number, fullName: string, email: string, groupNumber: number,
 *     quizzes: Record<number, number|null>, assignments: Record<number, number|null>,
 *     average: number|null }[]
 * }>}
 */
const gradebookOf = async (moduleId) => {
	const [[module]] = await Module.findById(moduleId);
	if (!module) throw new ApiError("Module not found", 404);
	const [[students], [quizzes], [assignments], [quizResults], [assignmentResults]] = await Promise.all([
		Gradebook.students(moduleId),
		Gradebook.quizzes(moduleId),
		Gradebook.assignments(moduleId),
		Gradebook.quizResults(moduleId),
		Gradebook.assignmentResults(moduleId),
	]);
	const scores = new Map(quizResults.map((row) => [`${row.quizId}:${row.studentId}`, row.score]));
	const grades = new Map(
		assignmentResults.map((row) => [`${row.assignmentId}:${row.studentId}`, row.grade])
	);

	return {
		module: { id: module.id, name: module.name },
		quizzes: quizzes.map(({ id, name, total }) => ({ id, name, total: Number(total) })),
		assignments: assignments.map(({ id, name, maxGrade }) => ({ id, name, maxGrade })),
		students: students.map((student) => {
			const quizMarks = Object.fromEntries(
				quizzes.map((quiz) => [quiz.id, scores.get(`${quiz.id}:${student.id}`) ?? null])
			);
			const assignmentMarks = Object.fromEntries(
				assignments.map((a) => [a.id, grades.get(`${a.id}:${student.id}`) ?? null])
			);
			const average = averageOf([
				...quizzes.map((quiz) => ({ value: quizMarks[quiz.id], outOf: Number(quiz.total) })),
				...assignments.map((a) => ({ value: assignmentMarks[a.id], outOf: a.maxGrade })),
			]);
			return {
				id: student.id,
				fullName: student.fullName,
				email: student.email,
				groupNumber: student.groupNumber,
				quizzes: quizMarks,
				assignments: assignmentMarks,
				average,
			};
		}),
	};
};

/** The gradebook as a spreadsheet: one row per student, one column per quiz and assignment. */
const gradebookCsv = (book) => {
	const header = [
		"Student",
		"Email",
		"Group",
		...book.quizzes.map((quiz) => `Quiz: ${quiz.name} (/${quiz.total})`),
		...book.assignments.map((a) => `Assignment: ${a.name} (/${a.maxGrade})`),
		`Average (/${AVERAGE_SCALE})`,
	];
	const rows = book.students.map((student) => [
		student.fullName,
		student.email,
		student.groupNumber,
		...book.quizzes.map((quiz) => student.quizzes[quiz.id]),
		...book.assignments.map((a) => student.assignments[a.id]),
		student.average,
	]);
	return toCsv([header, ...rows], { bom: true });
};

/** "gradebook-software-engineering.csv" */
const gradebookFileName = (moduleName) =>
	`gradebook-${
		String(moduleName)
			.normalize("NFKD")
			.replace(/[\u0300-\u036f]/g, "")
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-+|-+$/g, "") || "module"
	}.csv`;

module.exports = { gradebookOf, gradebookCsv, gradebookFileName, averageOf, AVERAGE_SCALE };
