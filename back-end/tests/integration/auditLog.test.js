jest.mock("../../utils/mailer", () => ({
	...jest.requireActual("../../utils/mailer"),
	sendTemplateEmail: jest.fn().mockResolvedValue(),
}));

const db = require("../../config/database");
const { seedSchool } = require("./helpers/fixtures");
const { signInAll } = require("./helpers/agents");

let ids;
let as;
const log = async (query = "") => (await as.admin.get(`/api/v1/audit-log${query}`)).body;
const latest = async () => (await log()).data[0];

beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
});

describe("the audit log records admin changes", () => {
	test("creating a student, with who did it", async () => {
		const res = await as.admin
			.post("/api/v1/students")
			.send({ fullName: "Nina New", email: "nina@test.local", classId: ids.class, groupNumber: 1 });
		expect(res.status).toBe(201);
		expect(await latest()).toEqual(
			expect.objectContaining({
				actorId: ids.admin,
				actorName: "Test Admin",
				action: "student.create",
				entityType: "student",
				entityId: null,
				summary: "Created student Nina New <nina@test.local>",
			})
		);
	});

	test("an update names the fields it changed", async () => {
		const [[{ id }]] = await db.query("SELECT id FROM users WHERE email = 'nina@test.local'");
		await as.admin.patch(`/api/v1/students/${id}`).send({ fullName: "Nina Newer" });
		expect(await latest()).toEqual(
			expect.objectContaining({
				action: "student.update",
				entityId: id,
				summary: "Updated student Nina New <nina@test.local>: full name",
			})
		);
	});

	test("a deleted student keeps their name in the log", async () => {
		const [[{ id }]] = await db.query("SELECT id FROM users WHERE email = 'nina@test.local'");
		expect((await as.admin.delete(`/api/v1/students/${id}`)).status).toBe(200);
		expect(await latest()).toEqual(
			expect.objectContaining({
				action: "student.delete",
				entityId: id,
				summary: "Deleted student Nina Newer <nina@test.local>",
			})
		);
	});

	test("cohorts, classes and modules", async () => {
		const put = await as.admin.put(`/api/v1/cohorts/${ids.otherCohort}`).send({ groupNumber: 3, teachers: [] });
		expect(put.status).toBe(200);
		expect((await latest()).summary).toBe("Updated cohort 2CS ISI G2: group number, teachers");
		await as.admin.delete(`/api/v1/cohorts/${ids.otherCohort}`);
		expect((await latest()).summary).toBe("Deleted cohort 2CS ISI G3");

		const created = await as.admin.post("/api/v1/classes").send({ className: "3CS", specialty: "SIW" });
		expect(created.status).toBe(201);
		expect((await latest()).summary).toBe("Added the specialty 3CS SIW");

		await as.admin.put(`/api/v1/modules/${ids.module}`).send({ name: "Databases 1" });
		expect(await latest()).toEqual(
			expect.objectContaining({ action: "module.update", summary: "Updated module Databases: name" })
		);
	});

	test("refused or failed requests are not logged", async () => {
		const before = (await log()).meta.total;
		expect((await as.admin.delete("/api/v1/students/999999")).status).toBe(404);
		expect((await as.admin.post("/api/v1/students").send({ fullName: "" })).status).toBe(400);
		expect((await as.teacher.delete(`/api/v1/students/${ids.student}`)).status).toBe(403);
		expect((await log()).meta.total).toBe(before);
	});
});

describe("reading the log", () => {
	test("newest first, 20 a page, with filters", async () => {
		const { data, meta } = await log();
		expect(meta).toEqual(expect.objectContaining({ page: 1, limit: 20, total: data.length }));
		const dates = data.map((entry) => entry.createdAt);
		expect([...dates].sort().reverse()).toEqual(dates);

		const deletes = await log("?action=student.delete");
		expect(deletes.data.map((e) => e.action)).toEqual(["student.delete"]);
		const cohorts = await log("?entityType=cohort");
		expect(cohorts.data).toHaveLength(2);
		const nina = await log("?q=nina");
		expect(nina.data).toHaveLength(3);
		const future = await log(`?from=${new Date(Date.now() + 864e5).toISOString()}`);
		expect(future.data).toEqual([]);
	});

	test("admins only, with checked filters", async () => {
		expect((await as.teacher.get("/api/v1/audit-log")).status).toBe(403);
		const bad = await as.admin.get("/api/v1/audit-log?entityType=quiz&from=yesterday");
		expect(bad.status).toBe(400);
		expect(bad.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(["entityType", "from"]));
	});

	test("an entry outlives its author's account", async () => {
		const [[entry]] = await db.query("SELECT id FROM audit_log ORDER BY id LIMIT 1");
		await db.query("SET FOREIGN_KEY_CHECKS = 1");
		await db.query("UPDATE audit_log SET actor_id = NULL WHERE id = ?", [entry.id]);
		const [[row]] = await db.query("SELECT actor_name FROM audit_log WHERE id = ?", [entry.id]);
		expect(row.actorName).toBe("Test Admin");
	});
});
