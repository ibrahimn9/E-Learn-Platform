const { progressSummary } = require("../../services/courseService");

describe("progressSummary", () => {
	test("adds documents and videos, rounding the percentage down", () => {
		expect(
			progressSummary({ documents: 4, documentsFinished: 3, videos: 2, videosFinished: 1 })
		).toEqual({
			documents: { finished: 3, total: 4 },
			videos: { finished: 1, total: 2 },
			finished: 4,
			total: 6,
			percent: 66,
		});
	});

	test("reaches 100 only when everything is finished", () => {
		expect(progressSummary({ documents: 200, documentsFinished: 199 }).percent).toBe(99);
		expect(progressSummary({ documents: 2, documentsFinished: 2, videos: 1, videosFinished: 1 }).percent).toBe(100);
	});

	test("a module without content, or without a row, is at 0", () => {
		expect(progressSummary(undefined)).toMatchObject({ finished: 0, total: 0, percent: 0 });
		expect(progressSummary({ documents: "0", videos: "0" }).percent).toBe(0);
	});

	test("counts that MySQL returns as strings are read as numbers", () => {
		expect(progressSummary({ documents: "3", documentsFinished: "1" })).toMatchObject({
			finished: 1,
			total: 3,
			percent: 33,
		});
	});
});
