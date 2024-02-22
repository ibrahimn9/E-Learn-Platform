const db = require("../../config/database");
const { seedSchool } = require("./helpers/fixtures");
const { signInAll } = require("./helpers/agents");

let ids;
let as;
const inDays = (days) => new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();

const newQuiz = async (quizName) => {
	const res = await as.teacher
		.post("/api/v1/quizzes")
		.send({ quizName, moduleId: ids.module, duration: 20, endTime: inDays(2) });
	expect(res.status).toBe(201);
	const [[{ id }]] = await db.query("SELECT id FROM quizzes WHERE quiz_name = ?", [quizName]);
	return id;
};

beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
	ids.quiz = await newQuiz("Geography");
	const added = await as.teacher.post(`/api/v1/quizzes/${ids.quiz}/questions/bulk`).send({
		questions: [
			{ text: "Pick the capitals", note: 2 },
			{ text: "The capital of Italy", type: "single", note: 1 },
			{ text: "Paris is in France", type: "true_false", note: 1 },
			{ text: "The capital of France", type: "short_answer", note: 3 },
		],
		options: [
			[
				{ text: "Rome", isCorrect: true },
				{ text: "Lyon", isCorrect: false },
				{ text: "Madrid", isCorrect: true },
			],
			[
				{ text: "Rome", isCorrect: true },
				{ text: "Milan", isCorrect: false },
			],
			[
				{ text: "false", isCorrect: false },
				{ text: "true", isCorrect: true },
			],
			[{ text: "Paris" }, { text: "Paris, France" }],
		],
	});
	expect(added.status).toBe(201);
});

describe("question types", () => {
	test("the teacher sees each type with its right answers", async () => {
		const res = await as.teacher.get(`/api/v1/quizzes/${ids.quiz}/questions`);
		const questions = res.body.data.questions ?? res.body.data;
		expect(questions.map((q) => q.type)).toEqual(["multiple", "single", "true_false", "short_answer"]);
		const trueFalse = questions[2];
		expect(trueFalse.options.map((o) => [o.optionText, o.isCorrect])).toEqual([
			["True", 1],
			["False", 0],
		]);
		expect(questions[3].options.map((o) => o.optionText)).toEqual(["Paris", "Paris, France"]);
	});

	test("a student gets the types, but not the accepted answers of a short answer", async () => {
		const res = await as.student.post(`/api/v1/quizzes/${ids.quiz}/attempt`);
		expect(res.status).toBe(200);
		const { questions } = res.body.data;
		expect(questions.map((q) => q.type)).toEqual(["multiple", "single", "true_false", "short_answer"]);
		expect(questions[2].options).toEqual(["True", "False"]);
		expect(questions[3].options).toEqual([]);
		expect(JSON.stringify(res.body)).not.toContain("Paris, France");
	});

	test("each type is scored: short answers ignore case, accents and spacing", async () => {
		const { questions } = (await as.student.post(`/api/v1/quizzes/${ids.quiz}/attempt`)).body.data;
		const optionId = (q, text) => q.optionsIds[q.options.indexOf(text)];
		const res = await as.student.post(`/api/v1/quizzes/${ids.quiz}/results`).send({
			responses: [
				// only one of the two capitals: wrong
				{ questionId: questions[0].id, userOptions: [optionId(questions[0], "Rome")] },
				{ questionId: questions[1].id, userOptions: [optionId(questions[1], "Rome")] },
				{ questionId: questions[2].id, userOptions: [optionId(questions[2], "True")] },
				{ questionId: questions[3].id, answer: "  pàris " },
			],
		});
		expect(res.status).toBe(200);
		expect(res.body.data).toEqual({ score: 5, total: 7 });
	});
});

describe("checks by type", () => {
	const add = (body) => as.teacher.post(`/api/v1/quizzes/${ids.quiz}/questions`).send({ questionText: "Q", ...body });

	test.each([
		[
			"two right options in a single choice",
			{ type: "single", options: [{ text: "A", isCorrect: true }, { text: "B", isCorrect: true }] },
			"Exactly one option must be correct",
		],
		[
			"a true or false with other options",
			{ type: "true_false", options: [{ text: "Yes", isCorrect: true }, { text: "No", isCorrect: false }] },
			'A true or false question has the two options "True" and "False"',
		],
		["a short answer without an accepted answer", { type: "short_answer", options: [] }, "Give between 1 and 10 accepted answers"],
		["an unknown type", { type: "essay", options: [] }, "type must be one of multiple, single, true_false, short_answer"],
	])("%s is refused", async (_label, body, message) => {
		const res = await add(body);
		expect(res.status).toBe(400);
		expect(res.body.errors.map((e) => e.message)).toContain(message);
	});

	test("a question changes type only with options that suit the new one", async () => {
		const created = await add({ options: [{ text: "A", isCorrect: true }, { text: "B", isCorrect: false }] });
		expect(created.status).toBe(201);
		const [[{ id }]] = await db.query("SELECT id FROM questions WHERE quiz_id = ? ORDER BY id DESC LIMIT 1", [ids.quiz]);

		const without = await as.teacher.put(`/api/v1/questions/${id}`).send({ type: "short_answer" });
		expect(without.status).toBe(400);
		expect(without.body.errors).toContainEqual({
			field: "options",
			message: "Give the options of the new type of question",
		});

		const changed = await as.teacher.put(`/api/v1/questions/${id}`).send({ type: "short_answer", options: [{ text: "A" }] });
		expect(changed.status).toBe(200);
		const [[row]] = await db.query("SELECT type FROM questions WHERE id = ?", [id]);
		expect(row.type).toBe("short_answer");

		// new options are checked against the stored type
		const wrong = await as.teacher.put(`/api/v1/questions/${id}`).send({ options: [] });
		expect(wrong.status).toBe(400);
		expect(wrong.body.errors).toContainEqual({ field: "options", message: "Give between 1 and 10 accepted answers" });
	});
});
