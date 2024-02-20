const db = require("../../config/database");
const { seedSchool } = require("./helpers/fixtures");
const { signInAll } = require("./helpers/agents");

let ids;
let as;
const insert = async (sql, params) => (await db.query(sql, params))[0].insertId;
const nextWeek = () => new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
	ids.assignment = await insert(
		"INSERT INTO assignments (name, module_id, teacher_id, time_end, max_grade) VALUES ('ER model', ?, ?, ?, 10)",
		[ids.module, ids.teacher, new Date(Date.now() + 3600 * 1000)]
	);
	await insert(
		"INSERT INTO submissions (assignment_id, student_id, taken, submit_link) VALUES (?, ?, 1, '/uploads/work.pdf')",
		[ids.assignment, ids.student]
	);
	ids.quiz = await insert(
		"INSERT INTO quizzes (quiz_name, module_id, teacher_id, duration) VALUES ('SQL basics', ?, ?, 10)",
		[ids.module, ids.teacher]
	);
	await insert("INSERT INTO questions (quiz_id, question_text, note) VALUES (?, 'Q1', 4), (?, 'Q2', 6)", [
		ids.quiz,
		ids.quiz,
	]);
	await insert("INSERT INTO results (quiz_id, student_id, score) VALUES (?, ?, 5)", [ids.quiz, ids.student]);
});

const evaluations = () => `/api/v1/assignments/${ids.assignment}/evaluations`;

describe("grading an assignment", () => {
	test("a new assignment is marked out of 20 unless told otherwise", async () => {
		const res = await as.teacher
			.post("/api/v1/assignments")
			.send({ name: "Normalisation", moduleId: ids.module, timeEnd: nextWeek() });
		expect(res.status).toBe(201);
		const created = await as.teacher.get(`/api/v1/assignments/${res.body.data.id}`);
		expect(created.body.data.maxGrade).toBe(20);
	});

	test.each([
		["no grade", {}, "grade", "Give a grade"],
		["a negative grade", { grade: -1 }, "grade", "The grade must be a number, 0 or more"],
		["a grade above the maximum", { grade: 11 }, "grade", "The grade must be at most 10"],
		[
			"feedback too long",
			{ grade: 5, feedback: "x".repeat(5001) },
			"feedback",
			"Feedback must be at most 5000 characters",
		],
	])("%s is refused", async (_label, body, field, message) => {
		const res = await as.teacher.post(evaluations()).send({ studentId: ids.student, ...body });
		expect(res.status).toBe(400);
		expect(res.body.errors).toContainEqual({ field, message });
	});

	test("the teacher grades with feedback, then changes the grade", async () => {
		let res = await as.teacher
			.post(evaluations())
			.send({ studentId: ids.student, grade: 7.5, feedback: "  Good model, check the cardinalities.  " });
		expect(res.status).toBe(201);
		res = await as.teacher.post(evaluations()).send({ studentId: ids.student, grade: 8, feedback: "Fixed." });
		expect(res.status).toBe(200);

		const submissions = await as.teacher.get(`/api/v1/assignments/${ids.assignment}/submissions`);
		expect(submissions.body.data[0]).toMatchObject({ grade: 8, feedback: "Fixed.", status: null });
	});

	test("the student sees the grade, its maximum and the feedback", async () => {
		const mine = await as.student.get("/api/v1/assignments/mine");
		expect(mine.body.data.find((a) => a.id === ids.assignment)).toMatchObject({
			grade: 8,
			maxGrade: 10,
			feedback: "Fixed.",
		});
	});

	test("the maximum cannot go below a grade already given", async () => {
		const res = await as.teacher.put(`/api/v1/assignments/${ids.assignment}`).send({ maxGrade: 5 });
		expect(res.status).toBe(409);
		expect((await as.teacher.put(`/api/v1/assignments/${ids.assignment}`).send({ maxGrade: 8 })).status).toBe(200);
	});

	test("a student or another teacher cannot grade", async () => {
		const body = { studentId: ids.student, grade: 10 };
		expect((await as.student.post(evaluations()).send(body)).status).toBe(403);
		expect((await as.outsiderTeacher.post(evaluations()).send(body)).status).toBe(403);
	});
});

describe("gradebook", () => {
	const url = () => `/api/v1/modules/${ids.module}/gradebook`;

	test("lists every student of the module with their marks and average", async () => {
		const res = await as.teacher.get(url());
		expect(res.status).toBe(200);
		const book = res.body.data;
		expect(book.quizzes).toEqual([{ id: ids.quiz, name: "SQL basics", total: 10 }]);
		expect(book.assignments).toEqual(
			expect.arrayContaining([{ id: ids.assignment, name: "ER model", maxGrade: 8 }])
		);
		const sam = book.students.find((s) => s.id === ids.student);
		// quiz 5/10 -> 10/20, assignment 8/8 -> 20/20
		expect(sam).toMatchObject({
			fullName: "Sam Student",
			quizzes: { [ids.quiz]: 5 },
			assignments: { [ids.assignment]: 8 },
			average: 15,
		});
		// a student of another cohort is not in this module's gradebook
		expect(book.students.map((s) => s.id)).not.toContain(ids.outsiderStudent);
	});

	test("downloads as a CSV file", async () => {
		const res = await as.teacher.get(`${url()}?format=csv`);
		expect(res.status).toBe(200);
		expect(res.headers["content-type"]).toBe("text/csv; charset=utf-8");
		expect(res.headers["content-disposition"]).toBe('attachment; filename="gradebook-databases.csv"');
		const [header, row] = res.text.replace(/^\uFEFF/, "").split("\r\n");
		expect(header).toMatch(/^Student,Email,Group,Quiz: SQL basics \(\/10\),Assignment: ER model \(\/8\),/);
		expect(row).toMatch(/^Sam Student,student@test\.local,1,5,8,/);
	});

	test("only the module's teachers and admins read it", async () => {
		expect((await as.admin.get(url())).status).toBe(200);
		expect((await as.student.get(url())).status).toBe(403);
		expect((await as.outsiderTeacher.get(url())).status).toBe(403);
		expect((await as.teacher.get(`${url()}?format=xml`)).status).toBe(400);
	});
});
