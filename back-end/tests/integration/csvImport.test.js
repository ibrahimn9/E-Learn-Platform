// emails are rendered for real but never sent
jest.mock("../../utils/mailer", () => ({
	...jest.requireActual("../../utils/mailer"),
	sendTemplateEmail: jest.fn().mockResolvedValue(),
}));

const db = require("../../config/database");
const { sendTemplateEmail } = require("../../utils/mailer");
const { seedSchool } = require("./helpers/fixtures");
const { signedIn } = require("./helpers/agents");
const { PASSWORDS } = require("./helpers/fixtures");

let admin;
let ids;
beforeEach(async () => {
	ids = await seedSchool();
	admin = await signedIn("admin@test.local", PASSWORDS.admin);
	jest.mocked(sendTemplateEmail).mockClear();
});

const upload = (csv) =>
	admin
		.post("/api/v1/students/import")
		.attach("file", Buffer.from(csv), { filename: "students.csv", contentType: "text/csv" });

const countStudents = async () => (await db.query("SELECT COUNT(*) AS n FROM users WHERE role = 'student'"))[0][0].n;

describe("student CSV import", () => {
	test("valid rows are created and users without a password are invited", async () => {
		const csv = [
			"fullName,email,classId,groupNumber,password",
			`Ada Lovelace,ada@test.local,${ids.class},1,`,
			`Alan Turing,alan@test.local,${ids.class},2,Turing12345`,
		].join("\n");
		const res = await upload(csv);
		expect(res.status).toBe(201);
		expect(res.body.data.imported).toBe(2);
		expect(res.body.data.invited).toBe(1);
		expect(sendTemplateEmail).toHaveBeenCalledTimes(1);
		expect(await countStudents()).toBe(4);
	});

	test("one invalid row rejects the whole file with a per-line report", async () => {
		const before = await countStudents();
		const csv = [
			"fullName,email,classId,groupNumber",
			`Ada Lovelace,ada@test.local,${ids.class},1`,
			`No Email,,${ids.class},1`,
			`Taken,student@test.local,${ids.class},1`,
		].join("\n");
		const res = await upload(csv);
		expect(res.status).toBe(400);
		expect(JSON.stringify(res.body)).toMatch(/email is required/);
		expect(JSON.stringify(res.body)).toMatch(/already exists/);
		expect(await countStudents()).toBe(before);
	});

	test("files with the old idClass/groupeNumber header still import", async () => {
		const csv = ["fullName,email,idClass,groupeNumber", `Grace Hopper,grace@test.local,${ids.class},1`].join("\n");
		const res = await upload(csv);
		expect(res.status).toBe(201);
		expect(res.body.data.imported).toBe(1);
	});

	test("a class can be named as the app shows it", async () => {
		const csv = ["fullName,email,class,group", "Grace Hopper,grace@test.local,2CS/ISI,1"].join("\n");
		const res = await upload(csv);
		expect(res.status).toBe(201);
		const [[row]] = await db.query(
			"SELECT c.class_id AS classId FROM users u JOIN student_profiles sp ON sp.user_id = u.id JOIN cohorts c ON c.id = sp.cohort_id WHERE u.email = 'grace@test.local'"
		);
		expect(row.classId).toBe(ids.class);
	});

	test("an unknown class name is reported on its line", async () => {
		const res = await upload(["fullName,email,class,group", "Grace Hopper,grace@test.local,2CS/XYZ,1"].join("\n"));
		expect(res.status).toBe(400);
		expect(JSON.stringify(res.body)).toMatch(/no cohort 1 in class 2CS\/XYZ/);
	});

	test("missing columns are reported", async () => {
		const res = await upload("fullName,email\nAda,ada@test.local\n");
		expect(res.status).toBe(400);
		expect(res.body.message).toMatch(/Missing column/);
	});
});
