/**
 * Records admin actions in the audit log (GET /api/v1/audit-log).
 *
 *   router.delete("/:studentId", allowedTo("admin"), audited("student.delete", {...}), deleteStudent)
 *
 * The record is read before the handler runs (a deleted student keeps
 * their name in the log), and the entry is written when the handler
 * answers with a success, before the answer leaves. A failure to write it
 * is logged and does not fail the request.
 */
const AuditLog = require("../models/auditLog.model");
const logger = require("../utils/logger");

/** "fullName, cohortId" -> "full name, cohort": the fields an update changed. */
const changedFields = (body = {}) =>
	Object.keys(body)
		.map((key) => key.replace(/Id$/, "").replace(/([A-Z])/g, " $1").toLowerCase())
		.join(", ");

/**
 * @param {string} action  "<entity>.<verb>", e.g. "student.delete"
 * @param {object} options
 * @param {string} options.entityType  "student", "teacher", "cohort", "class" or "module"
 * @param {keyof typeof AuditLog.LABELS} [options.label]  how to name the record of `idParam` before the change
 * @param {string} [options.idParam]  the route parameter with the record's id
 * @param {(context: any) => string} options.describe  the summary, from { body, label, response }
 */
const audited =
	(action, { entityType, label, idParam, describe }) =>
	async (req, res, next) => {
		const entityId = idParam ? Number(req.params[idParam]) : null;
		let before;
		try {
			before = label && entityId ? await AuditLog.LABELS[label](entityId) : undefined;
		} catch (err) {
			logger.warn({ err, action }, "Audit label not read");
		}
		// every answer goes through res.send (res.json calls it): the entry is
		// written once, on the first successful one, with the JSON body if any
		let body;
		let written = false;
		const json = res.json.bind(res);
		res.json = (response) => {
			body = response;
			return json(response);
		};
		const send = res.send.bind(res);
		res.send = (payload) => {
			if (written || res.statusCode >= 400) return send(payload);
			written = true;
			let summary = action;
			try {
				summary = describe({ body: req.body ?? {}, label: before ?? `#${entityId}`, response: body });
			} catch (err) {
				logger.warn({ err, action }, "Audit summary not built");
			}
			const entry = {
				actorId: req.user.id,
				actorName: req.user.fullName,
				action,
				entityType,
				entityId,
				summary,
				ip: req.ip,
			};
			AuditLog.create(entry)
				.catch((err) => logger.error({ err, action }, "Audit entry not written"))
				.finally(() => send(payload));
			return res;
		};
		next();
	};

/** Descriptions shared by the routes. */
const describe = {
	created: (noun) => ({ body }) => `Created ${noun} ${body.fullName} <${body.email}>`,
	imported: (noun) => ({ response }) =>
		`Imported ${response?.data?.imported ?? 0} ${noun} from a CSV file`,
	updated: (noun) => ({ body, label }) => `Updated ${noun} ${label}: ${changedFields(body) || "no change"}`,
	deleted: (noun) => ({ label }) => `Deleted ${noun} ${label}`,
};

module.exports = { audited, describe, changedFields };
