const express = require("express");
const swaggerUi = require("swagger-ui-express");
const { buildSpec } = require("../config/openapi");

/**
 * The API documentation: the OpenAPI document at /api/docs.json and Swagger
 * UI at /api/docs, built once when the server starts.
 */
const router = express.Router();
const spec = buildSpec();

router.get("/docs.json", (req, res) => res.json(spec));
router.use(
	"/docs",
	swaggerUi.serve,
	swaggerUi.setup(spec, {
		customSiteTitle: "E-Learn API",
		swaggerOptions: {
			// no call to the public validator from the page
			validatorUrl: null,
			// "Try it out" sends the session cookie and passes the CSRF check
			withCredentials: true,
			requestInterceptor: (request) => {
				request.headers["X-Requested-With"] = "XMLHttpRequest";
				return request;
			},
		},
	})
);

module.exports = router;
