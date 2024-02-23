const asyncHandler = require("express-async-handler");
const AuditLog = require("../models/auditLog.model");
const { listOptions } = require("../utils/listQuery");

/**
 * @desc    The audit log, newest first, 20 entries a page; filters:
 *          action, entityType, actorId, q (text), from and to (dates)
 * @route   GET /api/v1/audit-log
 * @access  admin
 */
const listAuditLog = asyncHandler(async (req, res) => {
	// always paginated: the log only grows
	const options = listOptions({ page: 1, ...req.query }, AuditLog.SORT_SPEC);
	const filters = /** @type {any} */ (req.query);
	const { rows, meta } = await AuditLog.search(filters, options);
	res.status(200).json({ data: rows, meta });
});

module.exports = { listAuditLog };
