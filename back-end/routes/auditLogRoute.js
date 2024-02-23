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

module.exports = router;
