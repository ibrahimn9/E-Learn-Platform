const db = require("../../config/database");
const { seedSchool } = require("./helpers/fixtures");
const { signInAll } = require("./helpers/agents");

let ids;
let as;

beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
});

const fields = (res) => res.body.errors.map((error) => error.field);

describe("id parameters", () => {
	test.each([
		["/api/v1/quizzes/abc", "quizId"],
		["/api/v1/quizzes/0/questions", "quizId"],
		["/api/v1/modules/1.5", "moduleId"],
		["/api/v1/assignments/-3", "assignmentId"],
	])("GET %s is a 400 naming %s", async (url, name) => {
		const res = await as.teacher.get(url);
		expect(res.status).toBe(400);
		expect(res.body.message).toBe(`${name} must be a positive integer`);
	});
});

describe("request bodies", () => {
	test("an empty quiz lists every missing field", async () => {
		const res = await as.teacher.post("/api/v1/quizzes").send({});
		expect(res.status).toBe(400);
		expect(fields(res)).toEqual(
			expect.arrayContaining(["quizName", "moduleId", "duration", "endTime"])
		);
	});

	test("a question needs two options and one correct answer", async () => {
		const quiz = await as.teacher.post("/api/v1/quizzes").send({
			quizName: "Validation",
			moduleId: ids.module,
			duration: 10,
			endTime: new Date(Date.now() + 86400000).toISOString(),
		});
		expect(quiz.status).toBe(201);
		const [[{ id: quizId }]] = await db.query("SELECT id FROM quizzes WHERE quiz_name = 'Validation'");

		const one = await as.teacher
			.post(`/api/v1/quizzes/${quizId}/questions`)
			.send({ questionText: "Q?", options: [{ text: "a", isCorrect: true }] });
		expect(one.status).toBe(400);

		const none = await as.teacher.post(`/api/v1/quizzes/${quizId}/questions`).send({
			questionText: "Q?",
			options: [
				{ text: "a", isCorrect: false },
				{ text: "b", isCorrect: false },
			],
		});
		expect(none.status).toBe(400);
		expect(none.body.message).toBe("At least one option must be correct");

		const ok = await as.teacher.post(`/api/v1/quizzes/${quizId}/questions`).send({
			questionText: "  Q?  ",
			note: "2",
			options: [
				{ text: " a ", isCorrect: "true" },
				{ text: "b", isCorrect: false },
			],
		});
		expect(ok.status).toBe(201);
	});

	test("resource links must be http(s)", async () => {
		const res = await as.teacher
			.post("/api/v1/resources")
			.send({ type: "link", link: "javascript:alert(1)", moduleId: ids.module });
		expect(res.status).toBe(400);
		expect(fields(res)).toEqual(["link"]);
	});

	test("the user search only accepts known roles", async () => {
		const res = await as.admin.get("/api/v1/users?role=root");
		expect(res.status).toBe(400);
	});

	test("a malformed reset link is refused before any lookup", async () => {
		const res = await as.anonymous
			.post("/api/v1/auth/reset-password")
			.send({ token: "not-a-token", newPassword: "Whatever12345" });
		expect(res.status).toBe(400);
		expect(res.body.message).toBe("Invalid or expired link");
	});
});

describe("lists", () => {
	test("users are paginated and sorted on request", async () => {
		const res = await as.admin.get("/api/v1/users?limit=2&page=1&sort=email&order=asc");
		expect(res.status).toBe(200);
		expect(res.body.data).toHaveLength(2);
		expect(res.body.meta).toMatchObject({ page: 1, limit: 2, sort: "email", order: "asc" });
		const emails = res.body.data.map((u) => u.email);
		expect([...emails].sort()).toEqual(emails);
		expect(res.body.meta.totalPages).toBe(Math.ceil(res.body.meta.total / 2));
	});

	test("an unknown sort key is a 400", async () => {
		const res = await as.admin.get("/api/v1/modules?sort=password");
		expect(res.status).toBe(400);
	});

	test("a teacher only lists the quizzes of their own modules", async () => {
		const own = await as.teacher.get("/api/v1/quizzes");
		const other = await as.outsiderTeacher.get("/api/v1/quizzes");
		expect(own.status).toBe(200);
		expect(own.body.data.length).toBeGreaterThan(0);
		expect(other.body.data).toEqual([]);
	});
});
