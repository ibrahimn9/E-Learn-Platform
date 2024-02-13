const groupBy = require("../../utils/groupBy");

describe("groupBy", () => {
	test("groups rows by a key, keeping their order", () => {
		const rows = [
			{ id: 1, chapter: 10 },
			{ id: 2, chapter: 20 },
			{ id: 3, chapter: 10 },
		];
		const groups = groupBy(rows, "chapter");
		expect(groups.get(10).map((r) => r.id)).toEqual([1, 3]);
		expect(groups.get(20).map((r) => r.id)).toEqual([2]);
		expect(groups.has(30)).toBe(false);
	});

	test("an empty list gives an empty map", () => {
		expect(groupBy([], "x").size).toBe(0);
	});
});
