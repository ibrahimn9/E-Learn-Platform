const db = require("../../config/database");
const { seedSchool } = require("./helpers/fixtures");
const { signInAll } = require("./helpers/agents");

let ids;
let as;
const inDays = (days) => new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();

/** A quiz with three questions, created by the teacher; returns its id. */
const quizWith = async (quizName, settings = {}) => {
	const res = await as.teacher
		.post("/api/v1/quizzes")
		.send({ quizName, moduleId: ids.module, duration: 20, endTime: inDays(2), ...settings });
	expect(res.status).toBe(201);
	const quizId = res.body.data.id;
	const added = await as.teacher.post(`/api/v1/quizzes/${quizId}/questions/bulk`).send({
		questions: [
			{ text: "Pick the primes", note: 2 },
			{ text: "SQL stands for", type: "short_answer", note: 1 },
			{ text: "2 + 2 = 5", type: "true_false", note: 1 },
		],
		options: [
			[
				{ text: "2", isCorrect: true },
				{ text: "3", isCorrect: true },
				{ text: "4", isCorrect: false },
				{ text: "9", isCorrect: false },
				{ text: "11", isCorrect: true },
			],
			[{ text: "Structured Query Language" }],
			[
				{ text: "True", isCorrect: false },
				{ text: "False", isCorrect: true },
			],
		],
	});
	expect(added.status).toBe(201);
	return quizId;
};

/** Moves the quiz deadline to the past, as if time had passed. */
const closeQuiz = (quizId) => db.query("UPDATE quizzes SET time_end = NOW() - INTERVAL 1 HOUR WHERE id = ?", [quizId]);

beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
});

describe("shuffling", () => {
	test("each student gets their own order, the same each time they open the quiz", async () => {
		const quizId = await quizWith("Shuffled", { shuffleQuestions: true, shuffleOptions: true });
		const open = async () => (await as.student.post(`/api/v1/quizzes/${quizId}/attempt`)).body.data.questions;
		const first = await open();
		const again = await open();
		expect(again).toEqual(first);

		const primes = first.find((q) => q.questionText === "Pick the primes");
		// options and their ids move together
		const pairs = primes.options.map((text, i) => [text, primes.optionsIds[i]]);
		const [stored] = await db.query("SELECT id, option_text FROM options WHERE question_id = ? ORDER BY id", [primes.id]);
		expect(new Map(pairs)).toEqual(new Map(stored.map((o) => [o.optionText, o.id])));
		// true or false keeps its order
		expect(first.find((q) => q.type === "true_false").options).toEqual(["True", "False"]);

		// the teacher's preview is in the quiz's order
		const preview = (await as.teacher.post(`/api/v1/quizzes/${quizId}/attempt`)).body.data.questions;
		expect(preview.map((q) => q.questionText)).toEqual(["Pick the primes", "SQL stands for", "2 + 2 = 5"]);
		expect(preview[0].options).toEqual(["2", "3", "4", "9", "11"]);
	});

	test("without the settings, the order is the teacher's", async () => {
		const quizId = await quizWith("In order");
		const { questions } = (await as.student.post(`/api/v1/quizzes/${quizId}/attempt`)).body.data;
		expect(questions.map((q) => q.questionText)).toEqual(["Pick the primes", "SQL stands for", "2 + 2 = 5"]);
	});
});

describe("reviewing the answers", () => {
	let quizId;
	let questions;

	beforeAll(async () => {
		quizId = await quizWith("Reviewed");
		({ questions } = (await as.student.post(`/api/v1/quizzes/${quizId}/attempt`)).body.data);
		const primes = questions[0];
		const optionId = (text) => primes.optionsIds[primes.options.indexOf(text)];
		const submitted = await as.student.post(`/api/v1/quizzes/${quizId}/results`).send({
			responses: [
				{ questionId: primes.id, userOptions: [optionId("2"), optionId("3"), optionId("11")] },
				{ questionId: questions[1].id, answer: "structured query language " },
				// the true or false is left out
			],
		});
		expect(submitted.body.data).toEqual({ score: 3, total: 4 });
	});

	test("every answer is kept with its points", async () => {
		const [rows] = await db.query(
			"SELECT question_id, option_ids, answer_text, is_correct, points FROM quiz_answers WHERE quiz_id = ? ORDER BY question_id",
			[quizId]
		);
		expect(rows.map((r) => [r.isCorrect, r.points, r.answerText])).toEqual([
			[1, 2, null],
			[1, 1, "structured query language"],
			[0, 0, null],
		]);
		expect(rows[0].optionIds).toHaveLength(3);
	});

	test("not before the deadline", async () => {
		const res = await as.student.get(`/api/v1/quizzes/${quizId}/review`);
		expect(res.status).toBe(403);
		expect(res.body.message).toBe("The answers can be reviewed once the deadline has passed");
		expect(res.body.availableAt).toEqual(expect.any(String));
		const [listed] = (await as.student.get(`/api/v1/modules/${ids.module}/quizzes`)).body.data.filter((q) => q.id === quizId);
		expect(listed.reviewAvailable).toBe(0);
	});

	test("after the deadline: the student's answers next to the right ones", async () => {
		await closeQuiz(quizId);
		const res = await as.student.get(`/api/v1/quizzes/${quizId}/review`);
		expect(res.status).toBe(200);
		const review = res.body.data;
		expect(review).toEqual(
			expect.objectContaining({ submitted: true, score: 3, total: 4, quiz: expect.objectContaining({ name: "Reviewed" }) })
		);
		const [primes, sql, trueFalse] = review.questions;
		expect(primes).toEqual(expect.objectContaining({ type: "multiple", isCorrect: true, points: 2, answered: true }));
		expect(primes.options.filter((o) => o.chosen).map((o) => o.optionText)).toEqual(["2", "3", "11"]);
		expect(primes.options.find((o) => o.optionText === "4")).toEqual(
			expect.objectContaining({ isCorrect: false, chosen: false })
		);
		expect(sql).toEqual(
			expect.objectContaining({
				answer: "structured query language",
				acceptedAnswers: ["Structured Query Language"],
				isCorrect: true,
			})
		);
		expect(trueFalse).toEqual(expect.objectContaining({ answered: false, isCorrect: false, points: 0 }));
		const [listed] = (await as.student.get(`/api/v1/modules/${ids.module}/quizzes`)).body.data.filter((q) => q.id === quizId);
		expect(listed.reviewAvailable).toBe(1);
	});

	test("the teacher sees any student's answers, at any time", async () => {
		const res = await as.teacher.get(`/api/v1/quizzes/${quizId}/review?studentId=${ids.student}`);
		expect(res.status).toBe(200);
		expect(res.body.data.score).toBe(3);
		expect((await as.teacher.get(`/api/v1/quizzes/${quizId}/review`)).status).toBe(400);
	});

	test("a student who did not take it still sees the right answers after the deadline", async () => {
		const otherQuiz = await quizWith("Missed");
		await closeQuiz(otherQuiz);
		const res = await as.student.get(`/api/v1/quizzes/${otherQuiz}/review`);
		expect(res.status).toBe(200);
		expect(res.body.data.submitted).toBe(false);
		expect(res.body.data.questions.every((q) => !q.answered)).toBe(true);
		expect(res.body.data.questions[1].acceptedAnswers).toEqual(["Structured Query Language"]);
	});

	test("never when the teacher turned it off, nor for students of other groups", async () => {
		const hidden = await quizWith("Hidden", { reviewAfterDeadline: false });
		await closeQuiz(hidden);
		const res = await as.student.get(`/api/v1/quizzes/${hidden}/review`);
		expect(res.status).toBe(403);
		expect(res.body.message).toBe("The review of this quiz is turned off");
		expect((await as.outsiderStudent.get(`/api/v1/quizzes/${quizId}/review`)).status).toBe(403);
	});
});

describe("quiz settings", () => {
	test("can be changed later and must be booleans", async () => {
		const quizId = await quizWith("Settings");
		const bad = await as.teacher.put(`/api/v1/quizzes/${quizId}`).send({ shuffleQuestions: "often" });
		expect(bad.status).toBe(400);
		expect(bad.body.errors).toContainEqual({ field: "shuffleQuestions", message: "shuffleQuestions must be true or false" });

		const res = await as.teacher.put(`/api/v1/quizzes/${quizId}`).send({ shuffleOptions: true, reviewAfterDeadline: false });
		expect(res.status).toBe(200);
		const quiz = (await as.teacher.get(`/api/v1/quizzes/${quizId}`)).body.data;
		expect(quiz).toEqual(
			expect.objectContaining({ shuffleQuestions: 0, shuffleOptions: 1, reviewAfterDeadline: 0, quizName: "Settings" })
		);
	});
});
