const db = require("../../config/database");
const { seedSchool } = require("./helpers/fixtures");
const { signInAll } = require("./helpers/agents");

let ids;
let as;
const inDays = (days) => new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();

const newQuiz = async (agent, quizName, moduleId) => {
	const res = await agent.post("/api/v1/quizzes").send({ quizName, moduleId, duration: 10, endTime: inDays(3) });
	expect(res.status).toBe(201);
	return res.body.data.id;
};

beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
	ids.oldQuiz = await newQuiz(as.teacher, "Week 1", ids.module);
	await as.teacher.post(`/api/v1/quizzes/${ids.oldQuiz}/questions/bulk`).send({
		questions: [
			{ text: "What does JOIN do?", type: "single", note: 2 },
			{ text: "Name the clause that filters groups", type: "short_answer", note: 1 },
		],
		options: [
			[
				{ text: "Combines rows of tables", isCorrect: true },
				{ text: "Deletes rows", isCorrect: false },
			],
			[{ text: "HAVING" }],
		],
	});
	ids.newQuiz = await newQuiz(as.teacher, "Final", ids.module);

	// a module the teacher does not teach, with its own quiz
	ids.otherModule = (
		await db.query("INSERT INTO modules (name, description, semester, editor_id) VALUES ('Networks', 'TCP/IP', 'S2', ?)", [
			ids.outsiderTeacher,
		])
	)[0].insertId;
	await db.query("INSERT INTO module_teachers (module_id, teacher_id) VALUES (?, ?)", [ids.otherModule, ids.outsiderTeacher]);
	ids.foreignQuiz = await newQuiz(as.outsiderTeacher, "Routing", ids.otherModule);
	await as.outsiderTeacher.post(`/api/v1/quizzes/${ids.foreignQuiz}/questions`).send({
		questionText: "What is a router?",
		options: [
			{ text: "A device", isCorrect: true },
			{ text: "A cable", isCorrect: false },
		],
	});
	[[{ id: ids.foreignQuestion }]] = await db.query("SELECT id FROM questions WHERE quiz_id = ?", [ids.foreignQuiz]);
});

describe("question bank", () => {
	test("lists the questions of every quiz of the module, with their answers", async () => {
		const res = await as.teacher.get(`/api/v1/modules/${ids.module}/questions`);
		expect(res.status).toBe(200);
		expect(res.body.data).toEqual([
			expect.objectContaining({
				questionText: "What does JOIN do?",
				type: "single",
				quizName: "Week 1",
				options: [
					expect.objectContaining({ optionText: "Combines rows of tables", isCorrect: 1 }),
					expect.objectContaining({ optionText: "Deletes rows", isCorrect: 0 }),
				],
			}),
			expect.objectContaining({ questionText: "Name the clause that filters groups", type: "short_answer" }),
		]);
	});

	test("filters by text", async () => {
		const res = await as.teacher.get(`/api/v1/modules/${ids.module}/questions?search=clause`);
		expect(res.body.data.map((q) => q.questionText)).toEqual(["Name the clause that filters groups"]);
	});

	test("is for the module's teachers only", async () => {
		expect((await as.outsiderTeacher.get(`/api/v1/modules/${ids.module}/questions`)).status).toBe(403);
		expect((await as.student.get(`/api/v1/modules/${ids.module}/questions`)).status).toBe(403);
	});
});

describe("copying questions into a quiz", () => {
	test("copies each question with its type, points and options", async () => {
		const bank = (await as.teacher.get(`/api/v1/modules/${ids.module}/questions`)).body.data;
		const res = await as.teacher
			.post(`/api/v1/quizzes/${ids.newQuiz}/questions/import`)
			.send({ questionIds: bank.map((q) => q.id) });
		expect(res.status).toBe(201);
		expect(res.body).toEqual({ message: "2 questions added", data: { count: 2 } });

		const copied = (await as.teacher.get(`/api/v1/quizzes/${ids.newQuiz}/questions`)).body.data.questions;
		expect(copied.map((q) => [q.questionText, q.type, q.note])).toEqual([
			["What does JOIN do?", "single", 2],
			["Name the clause that filters groups", "short_answer", 1],
		]);
		expect(copied[1].options.map((o) => o.optionText)).toEqual(["HAVING"]);
		// copies: editing one leaves the original alone
		expect(copied[0].id).not.toBe(bank[0].id);
		await as.teacher.put(`/api/v1/questions/${copied[0].id}`).send({ questionText: "What does an INNER JOIN do?" });
		const [[original]] = await db.query("SELECT question_text FROM questions WHERE id = ?", [bank[0].id]);
		expect(original.questionText).toBe("What does JOIN do?");
	});

	test("not from a module the teacher does not teach", async () => {
		const res = await as.teacher
			.post(`/api/v1/quizzes/${ids.newQuiz}/questions/import`)
			.send({ questionIds: [ids.foreignQuestion] });
		expect(res.status).toBe(403);
		expect(res.body.message).toBe("You can only copy questions from your modules");
	});

	test("unknown ids and bad bodies are refused, nothing is copied", async () => {
		const [[before]] = await db.query("SELECT COUNT(*) AS n FROM questions WHERE quiz_id = ?", [ids.newQuiz]);
		const missing = await as.teacher.post(`/api/v1/quizzes/${ids.newQuiz}/questions/import`).send({ questionIds: [999999] });
		expect(missing.status).toBe(404);
		const empty = await as.teacher.post(`/api/v1/quizzes/${ids.newQuiz}/questions/import`).send({ questionIds: [] });
		expect(empty.status).toBe(400);
		const [[after]] = await db.query("SELECT COUNT(*) AS n FROM questions WHERE quiz_id = ?", [ids.newQuiz]);
		expect(after.n).toBe(before.n);
	});
});
