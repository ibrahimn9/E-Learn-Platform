const { checkPassword, passwordValidator, MIN_LENGTH } = require("../../utils/passwordPolicy");

describe("password policy", () => {
	test("a long password with letters and digits passes", () => {
		expect(checkPassword("Correct4Horse")).toBeNull();
	});

	test(`passwords shorter than ${MIN_LENGTH} characters are refused`, () => {
		expect(checkPassword("Ab1")).toMatch(/at least/);
	});

	test("letters and digits are both required", () => {
		expect(checkPassword("onlyletterspassword")).toMatch(/letter and one digit/);
		expect(checkPassword("12345678901234")).toMatch(/letter and one digit/);
	});

	test("common passwords are refused whatever the case", () => {
		expect(checkPassword("Password123")).toMatch(/too common/);
	});

	test("non-strings are refused", () => {
		expect(checkPassword(undefined)).not.toBeNull();
		expect(checkPassword(12345678901)).not.toBeNull();
	});

	test("the express-validator adapter throws with the message", () => {
		expect(() => passwordValidator("short")).toThrow(/at least/);
		expect(passwordValidator("Correct4Horse")).toBe(true);
	});
});
