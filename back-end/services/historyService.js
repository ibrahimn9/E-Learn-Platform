/** A student's history: every quiz they took and piece of work they handed in, newest first. */
const History = require("../models/history.model");

/**
 * @returns {Promise<Array<
 *   { type: "quiz", id: number, name: string, moduleId: number, moduleName: string,
 *     date: Date, score: number, total: number } |
 *   { type: "assignment", id: number, name: string, moduleId: number, moduleName: string,
 *     date: Date, submitLink: string, grade: number|null, maxGrade: number,
 *     feedback: string|null, status: string|null }
 * >>}
 */
const historyOf = async (studentId) => {
	const [[quizzes], [submissions]] = await Promise.all([
		History.quizResults(studentId),
		History.submissions(studentId),
	]);
	return [
		...quizzes.map((row) => ({ type: "quiz", ...row, total: Number(row.total) })),
		...submissions.map((row) => ({ type: "assignment", ...row })),
	].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

module.exports = { historyOf };
