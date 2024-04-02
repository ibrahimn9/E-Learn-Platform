const request = require("supertest");
const { app } = require("./helpers/agents");

describe("API documentation", () => {
	test("serves the OpenAPI document", async () => {
		const res = await request(app).get("/api/docs.json");
		expect(res.status).toBe(200);
		expect(res.body.openapi).toMatch(/^3\./);
		expect(res.body.info.title).toBe("E-Learn API");
	});

	test("serves the Swagger UI page", async () => {
		const res = await request(app).get("/api/docs/");
		expect(res.status).toBe(200);
		expect(res.text).toContain("<title>E-Learn API</title>");
	});
});
