const express = require("express");
const { query } = require("express-validator");
const validate = require("../middlewares/validator");
const { protect, allowedTo } = require("../middlewares/auth");
const { listQuery } = require("../validators/common");
const AuditLog = require("../models/auditLog.model");
const { listAuditLog } = require("../controllers/auditLogController");

const ENTITY_TYPES = ["student", "teacher", "cohort", "class", "module"];

// /api/v1/audit-log (admins only): who changed which account, cohort, class or module
const router = express.Router();
router.use(protect, allowedTo("admin"));

router.get(
	"/",
	query("action")
		.optional()
		.matches(/^[a-z]+(\.[a-z]+)+$/)
		.withMessage("action looks like student.delete"),
	query("entityType").optional().isIn(ENTITY_TYPES).withMessage(`entityType must be one of ${ENTITY_TYPES.join(", ")}`),
	query("actorId").optional().isInt({ min: 1 }).withMessage("actorId must be a positive integer").toInt(),
	query("q").optional().isString().trim().isLength({ max: 100 }).withMessage("q must be at most 100 characters"),
	query(["from", "to"]).optional().isISO8601().withMessage("from and to must be dates").toDate(),
	...listQuery(Object.keys(AuditLog.SORTABLE)),
	validate,
	listAuditLog
);

/**
 * @openapi
 * tags:
 *   - name: Audit log
 *     description: Who created, changed or deleted which account, cohort, class or module
 * components:
 *   schemas:
 *     AuditEntry:
 *       type: object
 *       properties:
 *         id: { type: integer }
 *         actorId: { type: integer, nullable: true, description: null once the account is deleted }
 *         actorName: { type: string, description: Kept when the account is deleted }
 *         action: { type: string, example: student.delete }
 *         entityType: { type: string, enum: [student, teacher, cohort, class, module] }
 *         entityId: { type: integer, nullable: true }
 *         summary: { type: string }
 *         ip: { type: string, nullable: true }
 *         createdAt: { type: string, format: date-time }
 *
 * /audit-log:
 *   get:
 *     tags: [Audit log]
 *     summary: The audit log, newest first, by pages of 20 (admin)
 *     parameters:
 *       - { name: action, in: query, schema: { type: string, pattern: "^[a-z]+(\\.[a-z]+)+$", example: student.delete } }
 *       - { name: entityType, in: query, schema: { type: string, enum: [student, teacher, cohort, class, module] } }
 *       - { name: actorId, in: query, schema: { type: integer } }
 *       - { name: q, in: query, schema: { type: string, maxLength: 100 }, description: Text in the summary or the actor's name }
 *       - { name: from, in: query, schema: { type: string, format: date-time }, description: Entries from this time }
 *       - { name: to, in: query, schema: { type: string, format: date-time }, description: Entries before this time }
 *       - { name: sort, in: query, schema: { type: string, enum: [createdAt, action, actor], default: createdAt } }
 *       - { $ref: "#/components/parameters/Order" }
 *       - { $ref: "#/components/parameters/Page" }
 *       - { $ref: "#/components/parameters/Limit" }
 *     responses:
 *       200:
 *         description: One page of entries
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data: { type: array, items: { $ref: "#/components/schemas/AuditEntry" } }
 *                 meta: { $ref: "#/components/schemas/ListMeta" }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 */

module.exports = router;
