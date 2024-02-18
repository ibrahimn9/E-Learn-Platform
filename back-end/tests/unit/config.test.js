const path = require("path");

/**
 * Loads a fresh copy of the config with the given variables set.
 * @returns {typeof import("../../config")}
 */
const loadConfig = (vars) => {
	const saved = { ...process.env };
	Object.assign(process.env, vars);
	try {
		let config;
		jest.isolateModules(() => {
			config = require("../../config");
		});
		return /** @type {any} */ (config);
	} finally {
		process.env = saved;
	}
};

describe("config.trustProxy", () => {
	test.each([
		[undefined, false],
		["", false],
		["false", false],
		["true", true],
		["1", 1],
		["2", 2],
		["loopback", ["loopback"]],
		["10.0.0.0/8, 172.16.0.0/12", ["10.0.0.0/8", "172.16.0.0/12"]],
	])("TRUST_PROXY=%p gives %p", (value, expected) => {
		const vars = value === undefined ? {} : { TRUST_PROXY: value };
		if (value === undefined) delete process.env.TRUST_PROXY;
		expect(loadConfig(vars).trustProxy).toEqual(expected);
	});
});

describe("config.storageDir", () => {
	test("defaults to back-end/public", () => {
		delete process.env.STORAGE_DIR;
		expect(loadConfig({}).storageDir).toBe(path.resolve(__dirname, "..", "..", "public"));
	});

	test("resolves STORAGE_DIR to an absolute path", () => {
		expect(loadConfig({ STORAGE_DIR: "/data/elearn" }).storageDir).toBe("/data/elearn");
		expect(loadConfig({ STORAGE_DIR: "relative/dir" }).storageDir).toBe(
			path.resolve("relative/dir")
		);
	});
});
