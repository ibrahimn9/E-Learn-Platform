const db = require("../../config/database");
const { seedSchool } = require("./helpers/fixtures");
const { signInAll } = require("./helpers/agents");

let ids;
let as;
const insert = async (sql, params) => (await db.query(sql, params))[0].insertId;

beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
	ids.quiz = await insert(
		"INSERT INTO quizzes (quiz_name, module_id, teacher_id, duration) VALUES ('SQL basics', ?, ?, 10)",
		[ids.module, ids.teacher]
	);
	await insert("INSERT INTO questions (quiz_id, question_text, note) VALUES (?, 'Q1', 4), (?, 'Q2', 6)", [
		ids.quiz,
		ids.quiz,
	]);
	await insert("INSERT INTO results (quiz_id, student_id, score, created_at) VALUES (?, ?, 6, '2024-02-01 10:00:00')", [
		ids.quiz,
		ids.student,
	]);
	ids.assignment = await insert(
		"INSERT INTO assignments (name, module_id, teacher_id, max_grade) VALUES ('ER model', ?, ?, 10)",
		[ids.module, ids.teacher]
	);
	await insert(
		"INSERT INTO submissions (assignment_id, student_id, taken, submit_link, updated_at) VALUES (?, ?, 1, '/uploads/w.pdf', '2024-02-05 09:00:00')",
		[ids.assignment, ids.student]
	);
	await insert(
		"INSERT INTO assignment_results (assignment_id, student_id, grade, feedback) VALUES (?, ?, 7.5, 'Name the relations.')",
		[ids.assignment, ids.student]
	);
});

describe("student history", () => {
	test("lists quizzes and work, newest first, with their marks", async () => {
		const res = await as.student.get(`/api/v1/students/${ids.student}/history`);
		expect(res.status).toBe(200);
		expect(res.body.data).toEqual([
			expect.objectContaining({
				type: "assignment",
				id: ids.assignment,
				name: "ER model",
				moduleName: "Databases",
				grade: 7.5,
				maxGrade: 10,
				feedback: "Name the relations.",
				date: "2024-02-05T09:00:00.000Z",
			}),
			expect.objectContaining({
				type: "quiz",
				id: ids.quiz,
				name: "SQL basics",
				moduleId: ids.module,
				score: 6,
				total: 10,
				date: "2024-02-01T10:00:00.000Z",
			}),
		]);
	});

	test("is empty for a student who did nothing yet", async () => {
		const res = await as.outsiderStudent.get(`/api/v1/students/${ids.outsiderStudent}/history`);
		expect(res.body.data).toEqual([]);
	});

	test("is private to the student and admins", async () => {
		expect((await as.outsiderStudent.get(`/api/v1/students/${ids.student}/history`)).status).toBe(403);
		expect((await as.teacher.get(`/api/v1/students/${ids.student}/history`)).status).toBe(403);
		expect((await as.admin.get(`/api/v1/students/${ids.student}/history`)).status).toBe(200);
	});
});
