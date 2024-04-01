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
			XRequestedWith: {
				name: "X-Requested-With",
				in: "header",
				required: true,
				description: "Any value; refused without it, against cross-site requests.",
				schema: { type: "string", example: "XMLHttpRequest" },
			},
		},
		schemas: {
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
