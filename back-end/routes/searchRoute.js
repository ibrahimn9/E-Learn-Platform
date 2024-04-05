const express = require("express");
const { query } = require("express-validator");
const validate = require("../middlewares/validator");
const { protect } = require("../middlewares/auth");
const { search } = require("../controllers/searchController");
const { MIN_LENGTH, MAX_LENGTH } = require("../services/searchService");

// /api/v1/search: what the signed-in user can open, by text
const router = express.Router();

router.get(
	"/",
	protect,
	query("q")
		.isString()
		.withMessage("q is required")
		.bail()
		.trim()
		.isLength({ min: MIN_LENGTH, max: MAX_LENGTH })
		.withMessage(`Search for ${MIN_LENGTH} to ${MAX_LENGTH} characters`),
	validate,
	search
);

/**
 * @openapi
 * tags:
 *   - name: Search
 *     description: Text search over what the signed-in user can open
 * components:
 *   schemas:
 *     SearchGroup:
 *       type: object
 *       properties:
 *         items: { type: array, maxItems: 10, items: { type: object } }
 *         more: { type: boolean, description: There are matches past the first 10 }
 *
 * /search:
 *   get:
 *     tags: [Search]
 *     summary: Modules, documents and videos whose title or description contains the text
 *     description: >
 *       Only those of the user's modules (every module for an admin); students
 *       see only the videos that finished processing.
 *     parameters:
 *       - { name: q, in: query, required: true, schema: { type: string, minLength: 2, maxLength: 100 } }
 *     responses:
 *       200:
 *         description: The matches by kind
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     query: { type: string, description: The text searched for }
 *                     modules: { $ref: "#/components/schemas/SearchGroup" }
 *                     documents: { $ref: "#/components/schemas/SearchGroup" }
 *                     videos: { $ref: "#/components/schemas/SearchGroup" }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 */

module.exports = router;
