const { containsPattern } = require("../../utils/sqlLike");

describe("containsPattern", () => {
	test("wraps the text for a LIKE search", () => {
		expect(containsPattern("ali")).toBe("%ali%");
	});

	test("escapes the LIKE wildcards so they match literally", () => {
		expect(containsPattern("50%_off\\")).toBe("%50\\%\\_off\\\\%");
	});

	test("empty or missing input means no filter", () => {
		expect(containsPattern("   ")).toBeNull();
		expect(containsPattern(undefined)).toBeNull();
		expect(containsPattern(null)).toBeNull();
	});
});
