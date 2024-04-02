/**
 * The OpenAPI 3 description of the API, served at /api/docs.
 *
 * The shared parts (sessions, the CSRF header, errors) are defined here; each
 * route file describes its own endpoints in `@openapi` comments, which
 * swagger-jsdoc gathers when the server starts.
 */
const path = require("path");
const swaggerJsdoc = require("swagger-jsdoc");
const { version } = require("../package.json");

const definition = {
	openapi: "3.0.3",
	info: {
		title: "E-Learn API",
		version,
		description:
			"The API of E-Learn. Every path is under `/api/v1`. Sign in with " +
			"`POST /auth/sign-in`: the session is an httpOnly cookie the browser " +
			"sends with the next requests. Requests that change something " +
			"(POST, PUT, PATCH, DELETE) must carry the `X-Requested-With` header.",
		license: { name: "MIT", url: "https://opensource.org/licenses/MIT" },
	},
	servers: [{ url: "/api/v1" }],
	components: {
		securitySchemes: {
			session: {
				type: "apiKey",
				in: "cookie",
				name: "access_token",
				description: "Set by `POST /auth/sign-in`, cleared by `POST /auth/sign-out`.",
			},
		},
		parameters: {
			// paging is opt-in: without page or limit a list comes whole
			Page: {
				name: "page",
				in: "query",
				description: "Page number; giving it (or `limit`) turns paging on",
				schema: { type: "integer", minimum: 1, default: 1 },
			},
			Limit: {
				name: "limit",
				in: "query",
				description: "Rows per page",
				schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
			},
			Order: {
				name: "order",
				in: "query",
				schema: { type: "string", enum: ["asc", "desc"] },
			},
			XRequestedWith: {
				name: "X-Requested-With",
				in: "header",
				required: true,
				description: "Any value; refused without it, against cross-site requests.",
				schema: { type: "string", example: "XMLHttpRequest" },
			},
		},
		schemas: {
			ListMeta: {
				type: "object",
				description: "`page`, `limit` and `totalPages` only when the list is paged",
				properties: {
					page: { type: "integer", example: 1 },
					limit: { type: "integer", example: 20 },
					total: { type: "integer", example: 57 },
					totalPages: { type: "integer", example: 3 },
					sort: { type: "string", example: "name" },
					order: { type: "string", enum: ["asc", "desc"] },
				},
			},
			Error: {
				type: "object",
				properties: {
					status: { type: "string", enum: ["failed", "error"], example: "failed" },
					message: { type: "string", example: "Module not found" },
					requestId: { type: "string", description: "On a 500, to quote when reporting it" },
					errors: {
						type: "array",
						description: "Field errors of a 400",
						items: {
							type: "object",
							properties: {
								field: { type: "string", example: "email" },
								message: { type: "string", example: "Email is required" },
							},
						},
					},
				},
			},
		},
		responses: {
			BadRequest: {
				description: "The request is invalid; `errors` lists the fields",
				content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
			},
			Unauthorized: {
				description: "No valid session",
				content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
			},
			Forbidden: {
				description: "The session's role or module access does not allow it",
				content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
			},
			NotFound: {
				description: "No such record",
				content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
			},
		},
	},
	security: [{ session: [] }],
};

/** Builds the document from the definition and the comments of the route files. */
const buildSpec = () =>
	swaggerJsdoc({
		definition,
		apis: [path.join(__dirname, "..", "routes", "*.js")],
	});

module.exports = { buildSpec };
