const { generateToken, hashToken, TOKEN_TTL_MINUTES } = require("../../utils/tokens");

describe("one-time tokens", () => {
	test("only the hash of the token is meant to be stored", () => {
		const { token, hash } = generateToken("verify");
		expect(token).toMatch(/^[0-9a-f]{64}$/);
		expect(hash).toBe(hashToken(token));
		expect(hash).not.toBe(token);
	});

	test("two tokens are never the same", () => {
		expect(generateToken("reset").token).not.toBe(generateToken("reset").token);
	});

	test.each(["verify", "reset"])("%s tokens expire after their TTL", (purpose) => {
		const before = Date.now();
		const { expiresAt } = generateToken(purpose);
		const ttl = TOKEN_TTL_MINUTES[purpose] * 60 * 1000;
		expect(expiresAt.getTime()).toBeGreaterThanOrEqual(before + ttl);
		expect(expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + ttl);
	});

	test("reset links are short-lived compared with verification links", () => {
		expect(TOKEN_TTL_MINUTES.reset).toBeLessThan(TOKEN_TTL_MINUTES.verify);
	});

	test("hashing is deterministic and accepts non-strings", () => {
		expect(hashToken(123)).toBe(hashToken("123"));
	});
});
