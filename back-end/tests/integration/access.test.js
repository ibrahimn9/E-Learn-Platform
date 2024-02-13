const request = require("supertest");
const { seedSchool } = require("./helpers/fixtures");
const { app, signInAll } = require("./helpers/agents");

let ids;
let as;
beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
});

describe("CSRF protection", () => {
	test("a state-changing request without X-Requested-With is refused", async () => {
		const res = await request(app).post("/api/v1/auth/logOut").set("Origin", "http://localhost:5173");
		expect(res.status).toBe(403);
	});

	test("a request from another origin is refused", async () => {
		const res = await request(app)
			.post("/api/v1/auth/forgot-password")
			.set("Origin", "https://evil.example")
			.set("X-Requested-With", "XMLHttpRequest")
			.send({ email: "teacher@test.local" });
		expect(res.status).toBe(403);
	});
});

describe("authentication and roles", () => {
	test.each([
		["GET", "/api/v1/module"],
		["GET", "/api/v1/users"],
		["GET", "/api/v1/assignment/mine"],
	])("anonymous %s %s is 401", async (method, url) => {
		const res = await as.anonymous[method.toLowerCase()](url);
		expect(res.status).toBe(401);
	});

	test.each([
		["student", "GET", "/api/v1/users"],
		["teacher", "GET", "/api/v1/users"],
		["student", "GET", "/api/v1/cohort"],
		["teacher", "GET", "/api/v1/assignment/mine"],
	])("%s cannot %s %s (403)", async (who, method, url) => {
		const res = await as[who][method.toLowerCase()](url);
		expect(res.status).toBe(403);
	});

	test("admin lists users", async () => {
		const res = await as.admin.get("/api/v1/users?role=teacher");
		expect(res.status).toBe(200);
		expect(res.body.data.map((u) => u.email)).toEqual(
			expect.arrayContaining(["teacher@test.local", "otto@test.local"])
		);
	});
});

describe("module membership", () => {
	test("a student of the cohort reads the module, an outsider does not", async () => {
		expect((await as.student.get(`/api/v1/module/${ids.module}`)).status).toBe(200);
		expect((await as.outsiderStudent.get(`/api/v1/module/${ids.module}`)).status).toBe(403);
	});

	test("only a teacher of the module adds chapters", async () => {
		const url = `/api/v1/teacher/chapter/insert-new-chapter/${ids.module}`;
		const body = { title: "Transactions", description: "ACID" };
		expect((await as.outsiderTeacher.post(url).send(body)).status).toBe(403);
		expect((await as.student.post(url).send(body)).status).toBe(403);
		expect((await as.teacher.post(url).send(body)).status).toBe(201);
	});

	test("a teacher cannot read another teacher's modules", async () => {
		expect((await as.teacher.get(`/api/v1/teacher/${ids.outsiderTeacher}`)).status).toBe(403);
		expect((await as.teacher.get(`/api/v1/teacher/${ids.teacher}`)).status).toBe(200);
	});

	test("an unknown module id is 404, not a crash", async () => {
		expect((await as.admin.get("/api/v1/module/999999")).status).toBe(404);
	});
});
