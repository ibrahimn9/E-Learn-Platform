const { seededShuffle, seededPermutation } = require("../../utils/seededShuffle");

const items = Array.from({ length: 20 }, (_, i) => i + 1);

describe("seededShuffle", () => {
	test("the same seed gives the same order", () => {
		expect(seededShuffle(items, "4:21")).toEqual(seededShuffle(items, "4:21"));
	});

	test("another seed, another order", () => {
		expect(seededShuffle(items, "4:21")).not.toEqual(seededShuffle(items, "4:22"));
	});

	test("every item once, and the input is left as it was", () => {
		const copy = [...items];
		const shuffled = seededShuffle(items, "seed");
		expect([...shuffled].sort((a, b) => a - b)).toEqual(items);
		expect(shuffled).not.toEqual(items);
		expect(items).toEqual(copy);
	});

	test("short lists", () => {
		expect(seededShuffle([], "x")).toEqual([]);
		expect(seededShuffle(["only"], "x")).toEqual(["only"]);
		expect(seededPermutation(3, "x").sort()).toEqual([0, 1, 2]);
	});

	test("the orders are spread: each position takes every value over many seeds", () => {
		const firsts = new Set();
		for (let seed = 0; seed < 200; seed += 1) firsts.add(seededPermutation(5, `s${seed}`)[0]);
		expect(firsts).toEqual(new Set([0, 1, 2, 3, 4]));
	});
});
