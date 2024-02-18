const fs = require("fs");
const path = require("path");
const { removePublicFile } = require("../../utils/files");

const { STORAGE_DIR: PUBLIC } = require("../../utils/storage");

describe("removePublicFile", () => {
	let unlink;
	beforeEach(() => {
		unlink = jest.spyOn(fs.promises, "unlink").mockResolvedValue();
	});
	afterEach(() => unlink.mockRestore());

	test.each([
		["/uploads/a.pdf", path.join(PUBLIC, "uploads", "a.pdf")],
		["videos/v.mp4", path.join(PUBLIC, "videos", "v.mp4")],
		["/img/t.png", path.join(PUBLIC, "img", "t.png")],
	])("deletes %s inside the storage folder", (url, expected) => {
		removePublicFile(url);
		expect(unlink).toHaveBeenCalledWith(expected);
	});

	test.each([
		"/uploads/../../.env",
		"/uploads/sub/dir.pdf",
		"/etc/passwd",
		"/uploads/..\\..\\x",
		"",
		null,
	])("ignores %p (path traversal or other folders)", (url) => {
		removePublicFile(url);
		expect(unlink).not.toHaveBeenCalled();
	});
});
