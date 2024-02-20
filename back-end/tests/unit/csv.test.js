const { csvField, toCsv } = require("../../utils/csv");

describe("csvField", () => {
	test.each([
		[null, ""],
		[undefined, ""],
		[12.5, "12.5"],
		[0, "0"],
		[Number.NaN, ""],
		["plain", "plain"],
		["a, b", '"a, b"'],
		['say "hi"', '"say ""hi"""'],
		["two\nlines", '"two\nlines"'],
	])("%p is written %p", (value, expected) => {
		expect(csvField(value)).toBe(expected);
	});

	test.each(["=1+1", "+33 6", "-2", "@SUM(A1)", "\tx", "\rx"])(
		"%p cannot run as a formula",
		(value) => {
			expect(csvField(value).replace(/^"/, "").startsWith("'")).toBe(true);
		}
	);

	test("a formula with a comma is still quoted", () => {
		expect(csvField("=HYPERLINK(a,b)")).toBe("\"'=HYPERLINK(a,b)\"");
	});
});

describe("toCsv", () => {
	test("joins fields and ends lines with CRLF", () => {
		expect(toCsv([["Name", "Grade"], ["Sam", 15]])).toBe("Name,Grade\r\nSam,15\r\n");
	});

	test("starts with a byte order mark on demand", () => {
		expect(toCsv([["é"]], { bom: true })).toBe("\uFEFFé\r\n");
	});
});
