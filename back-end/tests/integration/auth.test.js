// emails are rendered for real but never sent
jest.mock("../../utils/mailer", () => ({
	...jest.requireActual("../../utils/mailer"),
	sendTemplateEmail: jest.fn().mockResolvedValue(),
}));

const db = require("../../config/database");
const { sendTemplateEmail } = require("../../utils/mailer");
const { seedSchool, PASSWORDS } = require("./helpers/fixtures");
const { agent, signedIn } = require("./helpers/agents");

/** Token from the link of the last email sent ("...token=abc" or ".../verify/abc"). */
const lastEmailLink = () => {
	const { data } = jest.mocked(sendTemplateEmail).mock.calls.at(-1)[0];
	return data.actionUrl;
};

let ids;
beforeEach(async () => {
	ids = await seedSchool();
	jest.mocked(sendTemplateEmail).mockClear();
});

describe("sign-in and session", () => {
	test("valid credentials open a session in an httpOnly cookie", async () => {
		const a = agent();
		const res = await a.post("/api/v1/auth/sign-in").send({ email: "teacher@test.local", password: PASSWORDS.teacher });
		expect(res.status).toBe(200);
		expect(res.body.data.role).toBe("teacher");
		expect(res.body.data.user).not.toHaveProperty("password");
		const cookie = res.headers["set-cookie"].join(";");
		expect(cookie).toMatch(/HttpOnly/i);

		const me = await a.get("/api/v1/auth/me");
		expect(me.status).toBe(200);
		expect(me.body.data.user.email).toBe("teacher@test.local");
	});

	test("wrong password and unknown email get the same answer", async () => {
		const wrong = await agent().post("/api/v1/auth/sign-in").send({ email: "teacher@test.local", password: "Nope12345678" });
		const unknown = await agent().post("/api/v1/auth/sign-in").send({ email: "nobody@test.local", password: "Nope12345678" });
		expect(wrong.status).toBe(400);
		expect(unknown.status).toBe(400);
		expect(wrong.body.message).toBe(unknown.body.message);
	});

	test("logout ends the session", async () => {
		const a = await signedIn("student@test.local", PASSWORDS.student);
		expect((await a.post("/api/v1/auth/sign-out")).status).toBe(200);
		expect((await a.get("/api/v1/auth/me")).status).toBe(401);
	});
});

describe("email verification", () => {
	beforeEach(async () => {
		await db.query("UPDATE users SET is_verified = 0 WHERE id = ?", [ids.student]);
	});

	test("an unverified account receives a link that verifies it once", async () => {
		const res = await agent().post("/api/v1/auth/sign-in").send({ email: "student@test.local", password: PASSWORDS.student });
		expect(res.status).toBe(202);
		expect(res.body.data.verificationRequired).toBe(true);
		expect(res.headers["set-cookie"]).toBeUndefined(); // no session before verification
		expect(sendTemplateEmail).toHaveBeenCalledTimes(1);

		const [, userId, token] = /\/verify-email\/(\d+)\/([0-9a-f]+)/.exec(lastEmailLink());
		const a = agent();
		const verified = await a.post("/api/v1/auth/verify-email").send({ userId, token });
		expect(verified.status).toBe(200);
		expect((await a.get("/api/v1/auth/me")).status).toBe(200);

		const reused = await agent().post("/api/v1/auth/verify-email").send({ userId, token });
		expect(reused.status).toBe(400);
	});
});

describe("password reset", () => {
	const forgot = (email) => agent().post("/api/v1/auth/forgot-password").send({ email });
	const tokenFromLink = () => new URL(lastEmailLink()).searchParams.get("token");

	test("the answer does not reveal whether the account exists", async () => {
		const known = await forgot("teacher@test.local");
		const unknown = await forgot("nobody@test.local");
		expect(known.status).toBe(200);
		expect(unknown.status).toBe(200);
		expect(known.body.message).toBe(unknown.body.message);
		expect(sendTemplateEmail).toHaveBeenCalledTimes(1);
	});

	test("a reset link changes the password once and revokes open sessions", async () => {
		const oldSession = await signedIn("teacher@test.local", PASSWORDS.teacher);
		await forgot("teacher@test.local");
		const token = tokenFromLink();

		const weak = await agent().post("/api/v1/auth/reset-password").send({ token: token, newPassword: "short" });
		expect(weak.status).toBe(400);

		const ok = await agent().post("/api/v1/auth/reset-password").send({ token: token, newPassword: "Brand9NewSecret" });
		expect(ok.status).toBe(200);

		const again = await agent().post("/api/v1/auth/reset-password").send({ token: token, newPassword: "Other9NewSecret" });
		expect(again.status).toBe(400);

		expect((await oldSession.get("/api/v1/auth/me")).status).toBe(401);
		await expect(signedIn("teacher@test.local", "Brand9NewSecret")).resolves.toBeDefined();
	});

	test("asking for a new link invalidates the previous one", async () => {
		await forgot("teacher@test.local");
		const first = tokenFromLink();
		await forgot("teacher@test.local");
		const res = await agent().post("/api/v1/auth/reset-password").send({ token: first, newPassword: "Brand9NewSecret" });
		expect(res.status).toBe(400);
	});
});
