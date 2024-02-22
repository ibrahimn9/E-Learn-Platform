const db = require("../../config/database");
const { seedSchool } = require("./helpers/fixtures");
const { signInAll } = require("./helpers/agents");

let ids;
let as;
const insert = async (sql, params) => (await db.query(sql, params))[0].insertId;
const inDays = (days) => new Date(Date.now() + days * 24 * 3600 * 1000);

beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
	// Two quizzes: the student took the first (6 / 10), nobody the second
	ids.quiz = await insert(
		"INSERT INTO quizzes (quiz_name, module_id, teacher_id, duration, time_end) VALUES ('SQL basics', ?, ?, 10, ?)",
		[ids.module, ids.teacher, inDays(-3)]
	);
	await db.query("INSERT INTO questions (quiz_id, question_text, note) VALUES (?, 'Q1', 4), (?, 'Q2', 6)", [
		ids.quiz,
		ids.quiz,
	]);
	await db.query("INSERT INTO results (quiz_id, student_id, score) VALUES (?, ?, 6)", [ids.quiz, ids.student]);
	ids.nextQuiz = await insert(
		"INSERT INTO quizzes (quiz_name, module_id, teacher_id, duration, time_end) VALUES ('Joins', ?, ?, 10, ?)",
		[ids.module, ids.teacher, inDays(2)]
	);
	// Two assignments: the student handed in the first, not graded yet
	ids.assignment = await insert(
		"INSERT INTO assignments (name, module_id, teacher_id, time_end) VALUES ('ER model', ?, ?, ?)",
		[ids.module, ids.teacher, inDays(5)]
	);
	await db.query("INSERT INTO submissions (assignment_id, student_id, taken, submit_link) VALUES (?, ?, 1, '/uploads/w.pdf')", [
		ids.assignment,
		ids.student,
	]);
	ids.lateAssignment = await insert(
		"INSERT INTO assignments (name, module_id, teacher_id, time_end) VALUES ('Normalisation', ?, ?, ?)",
		[ids.module, ids.teacher, inDays(30)]
	);
});

describe("admin dashboard", () => {
	test("counts accounts and content in SQL", async () => {
		const res = await as.admin.get("/api/v1/stats");
		expect(res.status).toBe(200);
		expect(res.body.data.accounts).toEqual({ students: 2, teachers: 2, admins: 1, pending: 0 });
		expect(res.body.data.content).toEqual(
			expect.objectContaining({ classes: 1, cohorts: 2, modules: 1, chapters: 1, quizzes: 2, assignments: 2 })
		);
		expect(res.body.data.content.videos).toEqual({ ready: 0, processing: 0, failed: 0 });
	});

	test("gives the students of each class and the activity of the last 8 weeks", async () => {
		const res = await as.admin.get("/api/v1/stats");
		expect(res.body.data.classes).toEqual([
			{ id: ids.class, name: "2CS", specialty: "ISI", students: 2, verified: 2 },
		]);
		const { activity } = res.body.data;
		expect(activity).toHaveLength(8);
		expect(activity.at(-1)).toEqual(expect.objectContaining({ quizzes: 1, submissions: 1 }));
		expect(activity.slice(0, -1).every((week) => week.quizzes === 0 && week.submissions === 0)).toBe(true);
	});

	test("is for admins only", async () => {
		expect((await as.teacher.get("/api/v1/stats")).status).toBe(403);
		expect((await as.student.get("/api/v1/stats")).status).toBe(403);
	});
});

describe("teacher dashboard", () => {
	test("gives submission rates and quiz averages per module", async () => {
		const res = await as.teacher.get(`/api/v1/teachers/${ids.teacher}/dashboard`);
		expect(res.status).toBe(200);
		expect(res.body.data.modules).toEqual([
			{
				id: ids.module,
				name: "Databases",
				students: 1,
				assignments: 2,
				quizzes: 2,
				// 1 piece of work handed in out of 2 assignments x 1 student
				submissionRate: 50,
				// only the quiz someone took counts: 6 / 10
				quizAverage: 60,
			},
		]);
	});

	test("lists the work waiting for a grade and the deadlines of the next two weeks", async () => {
		const res = await as.teacher.get(`/api/v1/teachers/${ids.teacher}/dashboard`);
		expect(res.body.data.toGrade).toEqual([
			{ id: ids.assignment, name: "ER model", moduleId: ids.module, moduleName: "Databases", waiting: 1 },
		]);
		expect(res.body.data.upcoming.map(({ type, id }) => [type, id])).toEqual([
			["quiz", ids.nextQuiz],
			["assignment", ids.assignment],
		]);
	});

	test("graded work leaves the list", async () => {
		await db.query("INSERT INTO assignment_results (assignment_id, student_id, grade) VALUES (?, ?, 15)", [
			ids.assignment,
			ids.student,
		]);
		const res = await as.teacher.get(`/api/v1/teachers/${ids.teacher}/dashboard`);
		expect(res.body.data.toGrade).toEqual([]);
	});

	test("a teacher without modules gets empty figures", async () => {
		const res = await as.outsiderTeacher.get(`/api/v1/teachers/${ids.outsiderTeacher}/dashboard`);
		expect(res.status).toBe(200);
		expect(res.body.data).toEqual({ modules: [], toGrade: [], upcoming: [] });
	});

	test("only the teacher themself or an admin can read it", async () => {
		expect((await as.outsiderTeacher.get(`/api/v1/teachers/${ids.teacher}/dashboard`)).status).toBe(403);
		expect((await as.student.get(`/api/v1/teachers/${ids.teacher}/dashboard`)).status).toBe(403);
		expect((await as.admin.get(`/api/v1/teachers/${ids.teacher}/dashboard`)).status).toBe(200);
	});
});
