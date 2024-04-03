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
