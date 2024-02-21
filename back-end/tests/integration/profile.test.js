const fs = require("fs");
const path = require("path");
const { seedSchool, PASSWORDS } = require("./helpers/fixtures");
const { signInAll, signedIn } = require("./helpers/agents");
const { AVATAR_DIR } = require("../../utils/storage");

let ids;
let as;
beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
});

const PNG = Buffer.concat([
	Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
	Buffer.alloc(32, 1),
]);

describe("PATCH /auth/me", () => {
	test("changes the user's own name", async () => {
		const res = await as.teacher.patch("/api/v1/auth/me").send({ fullName: "  Tess T. Teacher " });
		expect(res.status).toBe(200);
		expect(res.body.data.user).toMatchObject({ id: ids.teacher, fullName: "Tess T. Teacher" });
		expect(res.body.data.user).not.toHaveProperty("password");
		expect((await as.teacher.get("/api/v1/auth/me")).body.data.user.fullName).toBe("Tess T. Teacher");
	});

	test("refuses an empty name and anything but the name", async () => {
		const res = await as.teacher.patch("/api/v1/auth/me").send({ fullName: " " });
		expect(res.status).toBe(400);
		expect(res.body.errors).toContainEqual({ field: "fullName", message: "Full name is required" });

		await as.student.patch("/api/v1/auth/me").send({ fullName: "Sam", role: "admin", email: "x@y.z" });
		const me = (await as.student.get("/api/v1/auth/me")).body.data;
		expect(me).toMatchObject({ role: "student", user: { email: "student@test.local" } });
	});
});

describe("PUT /auth/password", () => {
	test("needs the current password", async () => {
		const res = await as.outsiderTeacher
			.put("/api/v1/auth/password")
			.send({ currentPassword: "wrong-one-123", newPassword: "Another12345" });
		expect(res.status).toBe(400);
		expect(res.body.errors).toContainEqual({
			field: "currentPassword",
			message: "The current password is not correct",
		});
	});

	test("applies the password policy and refuses the same password", async () => {
		let res = await as.outsiderTeacher
			.put("/api/v1/auth/password")
			.send({ currentPassword: PASSWORDS.teacher, newPassword: "short" });
		expect(res.status).toBe(400);
		expect(res.body.errors[0].field).toBe("newPassword");
		res = await as.outsiderTeacher
			.put("/api/v1/auth/password")
			.send({ currentPassword: PASSWORDS.teacher, newPassword: PASSWORDS.teacher });
		expect(res.body.errors).toContainEqual({
			field: "newPassword",
			message: "Choose a password different from the current one",
		});
	});

	test("changes it, keeps this session and ends the others", async () => {
		const other = await signedIn("otto@test.local", PASSWORDS.teacher);
		const res = await as.outsiderTeacher
			.put("/api/v1/auth/password")
			.send({ currentPassword: PASSWORDS.teacher, newPassword: "Brand-new-pass-42" });
		expect(res.status).toBe(200);
		expect((await as.outsiderTeacher.get("/api/v1/auth/me")).status).toBe(200);
		expect((await other.get("/api/v1/auth/me")).status).toBe(401);
		expect((await signedIn("otto@test.local", "Brand-new-pass-42").then(() => "ok"))).toBe("ok");
	});
});

describe("avatar", () => {
	test("uploads a picture, serves it to signed-in users and replaces it", async () => {
		let res = await as.student.raw
			.put("/api/v1/auth/me/avatar")
			.set("Origin", "http://localhost:5173")
			.set("X-Requested-With", "XMLHttpRequest")
			.attach("avatar", PNG, "me.png");
		expect(res.status).toBe(200);
		const first = res.body.data.user.avatar;
		expect(first).toMatch(/^\/avatars\/avatar-.+\.png$/);

		const served = await as.teacher.get(first);
		expect(served.status).toBe(200);
		expect(served.headers["x-content-type-options"]).toBe("nosniff");
		expect((await as.anonymous.get(first)).status).toBe(401);

		res = await as.student.raw
			.put("/api/v1/auth/me/avatar")
			.set("Origin", "http://localhost:5173")
			.set("X-Requested-With", "XMLHttpRequest")
			.attach("avatar", PNG, "new.png");
		const second = res.body.data.user.avatar;
		expect(second).not.toBe(first);
		// the old file goes
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(fs.existsSync(path.join(AVATAR_DIR, path.basename(first)))).toBe(false);

		res = await as.student.delete("/api/v1/auth/me/avatar");
		expect(res.body.data.user.avatar).toBeNull();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(fs.existsSync(path.join(AVATAR_DIR, path.basename(second)))).toBe(false);
	});

	test.each([
		["an HTML page named like a picture", Buffer.from("<html><script>alert(1)</script></html>"), "x.png", "The file is not a PNG, JPEG or WebP picture"],
		["an SVG", Buffer.from("<svg/>"), "x.svg", "File type not allowed. Allowed: .png, .jpg, .jpeg, .webp"],
	])("refuses %s", async (_label, content, name, message) => {
		const res = await as.student.raw
			.put("/api/v1/auth/me/avatar")
			.set("Origin", "http://localhost:5173")
			.set("X-Requested-With", "XMLHttpRequest")
			.attach("avatar", content, name);
		expect(res.status).toBe(400);
		expect(res.body.message).toBe(message);
	});
});
