/**
 * A shuffle that always gives the same order for the same seed: a student
 * who reopens a quiz finds the questions where they left them, without the
 * order being stored.
 */

/** 32-bit FNV-1a hash of a string. */
const hash = (text) => {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i += 1) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return h >>> 0;
};

/** mulberry32: a small, fast pseudo-random generator, numbers in [0, 1). */
const generator = (seed) => {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

/**
 * The indexes 0..length-1 in an order fixed by `seed` (Fisher-Yates).
 * @param {number} length
 * @param {string} seed
 */
const seededPermutation = (length, seed) => {
	const random = generator(hash(seed));
	const order = Array.from({ length }, (_, i) => i);
	for (let i = length - 1; i > 0; i -= 1) {
		const j = Math.floor(random() * (i + 1));
		[order[i], order[j]] = [order[j], order[i]];
	}
	return order;
};

/** A copy of `items` in the order of `seededPermutation`. */
const seededShuffle = (items, seed) => seededPermutation(items.length, seed).map((i) => items[i]);

module.exports = { seededShuffle, seededPermutation, hash };
