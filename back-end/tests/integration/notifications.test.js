jest.mock("../../utils/mailer", () => ({
	...jest.requireActual("../../utils/mailer"),
	sendTemplateEmail: jest.fn().mockResolvedValue(),
}));

const db = require("../../config/database");
const { sendTemplateEmail } = require("../../utils/mailer");
const { closeQueue } = require("../../jobs/queue");
const { seedSchool } = require("./helpers/fixtures");
const { signInAll } = require("./helpers/agents");

let ids;
let as;
const inDays = (days) => new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();
/** The emails sent so far, once the background jobs are done. */
const sentEmails = async () => {
	await closeQueue();
	return jest.mocked(sendTemplateEmail).mock.calls.map(([email]) => email);
};
const listOf = async (agent, query = "") => (await agent.get(`/api/v1/notifications${query}`)).body;

beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
});

beforeEach(async () => {
	await db.query("DELETE FROM notifications");
	jest.mocked(sendTemplateEmail).mockClear();
});

describe("what students are told about", () => {
	test("a new quiz: the module's students, in the app and by email", async () => {
		const res = await as.teacher
			.post("/api/v1/quizzes")
			.send({ quizName: "Joins", moduleId: ids.module, duration: 15, endTime: inDays(3) });
		expect(res.status).toBe(201);

		const { data, meta } = await listOf(as.student);
		expect(meta.unread).toBe(1);
		expect(data).toEqual([
			expect.objectContaining({
				type: "quiz",
				title: "New quiz in Databases: Joins",
				body: expect.stringMatching(/^15 minutes, to take before /),
				link: `modules/${ids.module}/quiz`,
				readAt: null,
			}),
		]);
		// G2 does not take the module
		expect((await listOf(as.outsiderStudent)).data).toEqual([]);

		const emails = await sentEmails();
		expect(emails).toEqual([
			expect.objectContaining({
				to: "student@test.local",
				subject: "New quiz in Databases: Joins",
				template: "notification",
				data: expect.objectContaining({
					fullName: "Sam Student",
					actionUrl: `http://localhost:5173/student/${ids.student}/modules/${ids.module}/quiz`,
					settingsUrl: `http://localhost:5173/student/${ids.student}/profile`,
				}),
			}),
		]);
	});

	test("a new assignment", async () => {
		const res = await as.teacher
			.post("/api/v1/assignments")
			.send({ name: "ER model", moduleId: ids.module, timeEnd: inDays(7) });
		expect(res.status).toBe(201);
		ids.assignment = res.body.data.id;

		const [notification] = (await listOf(as.student)).data;
		expect(notification).toEqual(
			expect.objectContaining({
				type: "assignment",
				title: "New assignment in Databases: ER model",
				link: `modules/${ids.module}/assignments`,
			})
		);
	});

	test("a grade, then a changed grade", async () => {
		await db.query("INSERT INTO submissions (assignment_id, student_id, taken, submit_link) VALUES (?, ?, 1, '/uploads/w.pdf')", [
			ids.assignment,
			ids.student,
		]);
		const evaluate = (body) =>
			as.teacher.post(`/api/v1/assignments/${ids.assignment}/evaluations`).send({ studentId: ids.student, ...body });
		expect((await evaluate({ grade: 14, feedback: "Good." })).status).toBe(201);
		expect((await evaluate({ grade: 16 })).status).toBe(200);

		const { data } = await listOf(as.student);
		expect(data.map(({ type, title, body, link }) => ({ type, title, body, link }))).toEqual([
			{ type: "grade", title: "Your grade was updated: ER model", body: "Grade: 16 / 20.", link: "history" },
			{
				type: "grade",
				title: "Your work was graded: ER model",
				body: "Grade: 14 / 20. Your teacher left feedback.",
				link: "history",
			},
		]);
	});

	test("no email for those who turned them off, the notification is still there", async () => {
		const res = await as.student.patch("/api/v1/auth/me").send({ emailNotifications: false });
		expect(res.status).toBe(200);
		expect(res.body.data.user.emailNotifications).toBe(0);

		await as.teacher
			.post("/api/v1/quizzes")
			.send({ quizName: "Views", moduleId: ids.module, duration: 10, endTime: inDays(2) });
		expect((await listOf(as.student)).meta.unread).toBe(1);
		expect(await sentEmails()).toEqual([]);

		await as.student.patch("/api/v1/auth/me").send({ emailNotifications: true });
	});
});

describe("reading notifications", () => {
	beforeEach(async () => {
		for (const quizName of ["Q1", "Q2", "Q3"]) {
			await as.teacher.post("/api/v1/quizzes").send({ quizName, moduleId: ids.module, duration: 10, endTime: inDays(2) });
		}
	});

	test("newest first, limited, or only the unread ones", async () => {
		const all = await listOf(as.student);
		expect(all.data.map((n) => n.title)).toEqual([
			"New quiz in Databases: Q3",
			"New quiz in Databases: Q2",
			"New quiz in Databases: Q1",
		]);
		expect((await listOf(as.student, "?limit=2")).data).toHaveLength(2);

		const read = await as.student.patch(`/api/v1/notifications/${all.data[0].id}/read`);
		expect(read.status).toBe(200);
		expect(read.body.meta).toEqual({ unread: 2 });
		const unread = await listOf(as.student, "?unread=true");
		expect(unread.data.map((n) => n.title)).toEqual(["New quiz in Databases: Q2", "New quiz in Databases: Q1"]);
	});

	test("all at once", async () => {
		const res = await as.student.post("/api/v1/notifications/read-all");
		expect(res.status).toBe(200);
		expect(res.body.meta).toEqual({ unread: 0 });
		const { data, meta } = await listOf(as.student);
		expect(meta.unread).toBe(0);
		expect(data.every((n) => n.readAt !== null)).toBe(true);
	});

	test("nobody reads or marks someone else's", async () => {
		const [mine] = (await listOf(as.student)).data;
		expect((await as.outsiderStudent.patch(`/api/v1/notifications/${mine.id}/read`)).status).toBe(404);
		expect((await listOf(as.student)).meta.unread).toBe(3);
		expect((await as.outsiderStudent.get("/api/v1/notifications")).body.data).toEqual([]);
	});

	test("bad parameters are refused", async () => {
		expect((await as.student.get("/api/v1/notifications?limit=500")).status).toBe(400);
		expect((await as.student.get("/api/v1/notifications?unread=yes")).status).toBe(400);
		expect((await as.student.patch("/api/v1/notifications/abc/read")).status).toBe(400);
	});

	test("signing in is required", async () => {
		const { agent } = require("./helpers/agents");
		expect((await agent().get("/api/v1/notifications")).status).toBe(401);
	});
});

describe("the notification emails setting", () => {
	test("is part of the account and must be a boolean", async () => {
		const me = (await as.teacher.get("/api/v1/auth/me")).body.data.user;
		expect(me.emailNotifications).toBe(1);
		const res = await as.teacher.patch("/api/v1/auth/me").send({ emailNotifications: "maybe" });
		expect(res.status).toBe(400);
		expect(res.body.errors).toContainEqual({
			field: "emailNotifications",
			message: "emailNotifications must be true or false",
		});
	});

	test("an empty change is refused, the name alone still works", async () => {
		expect((await as.teacher.patch("/api/v1/auth/me").send({})).status).toBe(400);
		const res = await as.teacher.patch("/api/v1/auth/me").send({ fullName: "Tess Teacher" });
		expect(res.status).toBe(200);
	});
});
