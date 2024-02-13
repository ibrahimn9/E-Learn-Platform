const fs = require("fs");
const os = require("os");
const path = require("path");
const { parseCsvFile } = require("../../utils/csvImport");

const writeCsv = (content) => {
	const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "csv-")), "users.csv");
	fs.writeFileSync(file, content);
	return file;
};

describe("parseCsvFile", () => {
	test("reads rows and normalises header names", async () => {
		const file = writeCsv("Full Name,Email\nAda Lovelace,ada@example.com\n");
		const { headers, rows } = await parseCsvFile(file);
		expect(headers).toEqual(expect.arrayContaining(["fullName", "email"]));
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ fullName: "Ada Lovelace", email: "ada@example.com" });
	});

	test("a UTF-8 byte order mark (Excel export) does not break the first header", async () => {
		const file = writeCsv("\uFEFFfullName,email\nAlan Turing,alan@example.com\n");
		const { headers, rows } = await parseCsvFile(file);
		expect(headers).toContain("fullName");
		expect(rows[0].fullName).toBe("Alan Turing");
	});

	test("unknown columns are dropped", async () => {
		const file = writeCsv("fullName,email,shoeSize\nGrace Hopper,grace@example.com,38\n");
		const { rows } = await parseCsvFile(file);
		expect(rows[0]).not.toHaveProperty("shoeSize");
	});
});

describe("parseCsvFile header spellings", () => {
	test.each(["full_name", "Full-Name", " FULLNAME "])("%p maps to fullName", async (header) => {
		const file = writeCsv(`${header},email\nKatherine Johnson,kj@example.com\n`);
		const { rows } = await parseCsvFile(file);
		expect(rows[0].fullName).toBe("Katherine Johnson");
	});
});
