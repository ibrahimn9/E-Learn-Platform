const { buildSpec } = require("../../config/openapi");

describe("OpenAPI document", () => {
	const spec = /** @type {any} */ (buildSpec());

	test("is an OpenAPI 3 document of this API", () => {
		expect(spec.openapi).toMatch(/^3\./);
		expect(spec.info.title).toBe("E-Learn API");
		expect(spec.servers).toEqual([{ url: "/api/v1" }]);
	});

	test("describes the session cookie and the shared error answers", () => {
		expect(spec.components.securitySchemes.session).toMatchObject({
			in: "cookie",
			name: "access_token",
		});
		expect(Object.keys(spec.components.responses)).toEqual(
			expect.arrayContaining(["BadRequest", "Unauthorized", "Forbidden", "NotFound"])
		);
	});
});

describe("OpenAPI document validity", () => {
	test("follows the OpenAPI schema, route comments included", async () => {
		const SwaggerParser = require("@apidevtools/swagger-parser");
		// validate() resolves the $refs in place: give it a copy
		const spec = JSON.parse(JSON.stringify(buildSpec()));
		await expect(SwaggerParser.validate(spec)).resolves.toBeDefined();
	});
});

/**
 * "get /quizzes/:quizId" for every route of the API router, nested
 * routers included (the prefix is read back from Express's mount regexp).
 */
const apiRoutes = () => {
	const routes = [];
	const walk = (stack, prefix) => {
		for (const layer of stack) {
			if (layer.route) {
				const path = layer.route.path === "/" && prefix ? "" : layer.route.path;
				// router.route().all() answers 405s, it is not an endpoint
				for (const method of Object.keys(layer.route.methods).filter((m) => m !== "_all")) {
					routes.push(`${method} ${prefix}${path}`);
				}
			} else if (layer.handle?.stack) {
				const mount = layer.regexp.source.match(/^\^\\(\/.*?)\\\/\?\(\?=/);
				walk(layer.handle.stack, prefix + (mount ? mount[1].replace(/\\\//g, "/") : ""));
			}
		}
	};
	walk(require("../../routes").stack, "");
	return routes;
};

describe("OpenAPI coverage", () => {
	const documented = Object.entries(/** @type {any} */ (buildSpec()).paths).flatMap(([path, operations]) =>
		Object.keys(operations)
			.filter((key) => key !== "parameters")
			.map((method) => `${method} ${path.replace(/\{(\w+)\}/g, ":$1")}`)
	);
	const routes = apiRoutes();

	test("documents every route", () => {
		expect(routes.filter((route) => !documented.includes(route))).toEqual([]);
	});

	test("documents no route that does not exist", () => {
		expect(documented.filter((route) => !routes.includes(route))).toEqual([]);
	});
});
