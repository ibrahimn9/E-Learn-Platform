// emails are rendered for real but never sent
jest.mock("../../utils/mailer", () => ({
	...jest.requireActual("../../utils/mailer"),
	sendTemplateEmail: jest.fn().mockResolvedValue(),
}));

const db = require("../../config/database");
const { seedSchool, PASSWORDS } = require("./helpers/fixtures");
const { signedIn } = require("./helpers/agents");

/**
 * Every role shares the `users` table and one id space: an endpoint for
 * one role must never act on an account of another role.
 */
let ids;
let admin;
beforeEach(async () => {
	ids = await seedSchool();
	admin = await signedIn("admin@test.local", PASSWORDS.admin);
});

const exists = async (id) => (await db.query("SELECT 1 FROM users WHERE id = ?", [id]))[0].length === 1;

describe("one account per email, whatever the role", () => {
	test("a teacher cannot be created with a student's email", async () => {
		const res = await admin.post("/api/v1/teachers").send({ fullName: "Dup", email: "student@test.local" });
		expect(res.status).toBe(409);
	});

	test("a student cannot be created with an admin's email", async () => {
		const res = await admin
			.post("/api/v1/students")
			.send({ fullName: "Dup", email: "admin@test.local", classId: ids.class, groupNumber: 1 });
		expect(res.status).toBe(409);
	});
});

describe("role-specific endpoints only touch their role", () => {
	test("DELETE /students/:id with a teacher id deletes nothing", async () => {
		const res = await admin.delete(`/api/v1/students/${ids.teacher}`);
		expect(res.status).toBe(404);
		expect(await exists(ids.teacher)).toBe(true);
	});

	test("DELETE /teachers/:id with the admin id deletes nothing", async () => {
		const res = await admin.delete(`/api/v1/teachers/${ids.admin}`);
		expect(res.status).toBe(404);
		expect(await exists(ids.admin)).toBe(true);
	});

	test("PATCH /students/:id with a teacher id is a 404", async () => {
		const res = await admin.patch(`/api/v1/students/${ids.teacher}`).send({ fullName: "Renamed" });
		expect(res.status).toBe(404);
	});

	test("deleting a student also removes their profile", async () => {
		const res = await admin.delete(`/api/v1/students/${ids.student}`);
		expect(res.status).toBe(200);
		const [profiles] = await db.query("SELECT 1 FROM student_profiles WHERE user_id = ?", [ids.student]);
		expect(profiles).toHaveLength(0);
	});
});

describe("GET /users/:userId", () => {
	test("answers with the account and its role", async () => {
		const res = await admin.get(`/api/v1/users/${ids.student}`);
		expect(res.status).toBe(200);
		expect(res.body.role).toBe("student");
		expect(res.body.data.cohortId).toBe(ids.cohort);
	});

	test("a role that does not match is a 404", async () => {
		const res = await admin.get(`/api/v1/users/${ids.student}?role=teacher`);
		expect(res.status).toBe(404);
	});

	test("admins are not part of the directory", async () => {
		const res = await admin.get(`/api/v1/users/${ids.admin}`);
		expect(res.status).toBe(404);
	});
});

describe("sessions", () => {
	test("a student session carries the cohort and group", async () => {
		const student = await signedIn("student@test.local", PASSWORDS.student);
		const res = await student.get("/api/v1/auth/me");
		expect(res.body.data).toMatchObject({
			role: "student",
			user: { id: ids.student, cohortId: ids.cohort, groupNumber: 1 },
		});
	});

	test("the role comes from the account, not from the session token", async () => {
		const teacher = await signedIn("teacher@test.local", PASSWORDS.teacher);
		await db.query("UPDATE users SET role = 'student' WHERE id = ?", [ids.teacher]);
		const res = await teacher.get(`/api/v1/teachers/${ids.teacher}/modules`);
		expect(res.status).toBe(403);
	});
});

describe("teacher links only accept teachers", () => {
	test("a module cannot list a student among its teachers", async () => {
		const res = await admin.post("/api/v1/modules").send({
			name: "Networks",
			semester: "S2",
			classes: [ids.class],
			teachers: [ids.teacher, ids.student],
			editor: ids.teacher,
		});
		expect(res.status).toBe(400);
		expect(res.body.message).toContain(String(ids.student));
		const [modules] = await db.query("SELECT 1 FROM modules WHERE name = 'Networks'");
		expect(modules).toHaveLength(0);
	});

	test("a student cannot be a module's editor", async () => {
		const res = await admin.put(`/api/v1/modules/${ids.module}`).send({ editor: ids.student });
		expect(res.status).toBe(400);
	});

	test("a cohort cannot list the admin among its teachers", async () => {
		const res = await admin
			.put(`/api/v1/cohorts/${ids.cohort}`)
			.send({ groupNumber: 1, teachers: [ids.admin] });
		expect(res.status).toBe(400);
	});
});

describe("unknown ids are 404s", () => {
	test.each([
		["cohort", (id) => `/api/v1/cohorts/${id}`],
		["class", (id) => `/api/v1/classes/${id}`],
		["mooc", (id) => `/api/v1/moocs/${id}`],
	])("GET a %s that does not exist", async (_, url) => {
		const res = await admin.get(url(999999));
		expect(res.status).toBe(404);
	});
});
