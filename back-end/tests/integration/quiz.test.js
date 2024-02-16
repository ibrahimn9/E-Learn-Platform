const db = require("../../config/database");
const { seedSchool } = require("./helpers/fixtures");
const { signInAll } = require("./helpers/agents");

let ids;
let as;
let quizId;
let questions;

beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();

	const endTime = new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString();
	const created = await as.teacher
		.post("/api/v1/quizzes")
		.send({ quizName: "SQL basics", moduleId: ids.module, duration: 20, endTime });
	expect(created.status).toBe(201);
	[[{ id: quizId }]] = await db.query("SELECT id FROM quizzes WHERE quiz_name = 'SQL basics'");

	const added = await as.teacher.post(`/api/v1/quizzes/${quizId}/questions/bulk`).send({
		questions: [
			{ text: "Which keyword reads rows?", note: 2 },
			{ text: "Pick the aggregate functions", note: 3 },
		],
		options: [
			[
				{ text: "SELECT", isCorrect: true },
				{ text: "UPSERT", isCorrect: false },
			],
			[
				{ text: "COUNT", isCorrect: true },
				{ text: "SUM", isCorrect: true },
				{ text: "WHERE", isCorrect: false },
			],
		],
	});
	expect(added.status).toBe(201);
});

describe("taking a quiz", () => {
	test("a student opening the quiz does not see the answers and gets a countdown", async () => {
		const res = await as.student.post(`/api/v1/quizzes/${quizId}/attempt`);
		expect(res.status).toBe(200);
		expect(res.body.data.scoreTotal).toBe(5);
		expect(res.body.data.secondsLeft).toBeGreaterThan(19 * 60);
		expect(res.body.data.secondsLeft).toBeLessThanOrEqual(20 * 60);
		expect(JSON.stringify(res.body)).not.toMatch(/isCorrect/);
		questions = res.body.data.questions;
	});

	test("a student outside the module cannot open it", async () => {
		const res = await as.outsiderStudent.post(`/api/v1/quizzes/${quizId}/attempt`);
		expect(res.status).toBe(403);
	});

	test("the score counts only fully correct answers, and a second submission is refused", async () => {
		const [q1, q2] = questions;
		const optionId = (q, text) => q.optionsIds[q.options.indexOf(text)];
		const responses = [
			{ questionId: q1.id, userOptions: [optionId(q1, "SELECT")] },
			{ questionId: q2.id, userOptions: [optionId(q2, "COUNT")] }, // SUM is missing
		];
		const res = await as.student.post(`/api/v1/quizzes/${quizId}/results`).send({ quizId, responses });
		expect(res.status).toBe(200);
		expect(res.body.data.score).toBe(2);
		expect(res.body.data.total).toBe(5);

		const again = await as.student.post(`/api/v1/quizzes/${quizId}/results`).send({ quizId, responses });
		expect(again.status).toBe(409);
	});

	test("the teacher sees the result of the student", async () => {
		const res = await as.teacher.get(`/api/v1/quizzes/${quizId}/results`);
		expect(res.status).toBe(200);
		expect(res.body.data).toEqual([expect.objectContaining({ email: "student@test.local", score: 2 })]);
	});
});

describe("writing questions", () => {
	test("a question added with an empty note is worth one point", async () => {
		const endTime = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
		await as.teacher
			.post("/api/v1/quizzes")
			.send({ quizName: "Default points", moduleId: ids.module, duration: 10, endTime })
			.expect(201);
		const [[{ id }]] = await db.query("SELECT id FROM quizzes WHERE quiz_name = 'Default points'");

		const res = await as.teacher.post(`/api/v1/quizzes/${id}/questions`).send({
			questionText: "Is 1 + 1 equal to 2?",
			note: "",
			options: [
				{ text: "Yes", isCorrect: true },
				{ text: "No", isCorrect: false },
			],
		});
		expect(res.status).toBe(201);
		const [[question]] = await db.query("SELECT note FROM questions WHERE quiz_id = ?", [id]);
		expect(question.note).toBe(1);
	});
});
