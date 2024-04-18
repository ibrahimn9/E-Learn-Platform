const db = require("../config/database");
const { containsPattern } = require("../utils/sqlLike");
const { findPage } = require("../utils/listQuery");

/** The audit log: one row per change an admin made. */
class AuditLog {
	/** Writes one entry; the summary is cut to the 500 characters of its column. */
	static create({ actorId, actorName, action, entityType, entityId = null, summary, ip = null }) {
		return db.execute(
			`INSERT INTO audit_log (actor_id, actor_name, action, entity_type, entity_id, summary, ip)
			 VALUES (?, ?, ?, ?, ?, ?, ?)`,
			[actorId, actorName, action, entityType, entityId, summary.slice(0, 500), ip]
		);
	}

	/** How each kind of record is named in the log. */
	static LABELS = {
		user: async (id) => {
			const [[row]] = await db.execute("SELECT full_name, email FROM users WHERE id = ?", [id]);
			return row && `${row.fullName} <${row.email}>`;
		},
		cohort: async (id) => {
			const [[row]] = await db.execute(
				`SELECT cl.name, cl.specialty, c.group_number
				   FROM cohorts c JOIN classes cl ON cl.id = c.class_id WHERE c.id = ?`,
				[id]
			);
			return row && `${row.name} ${row.specialty} G${row.groupNumber}`;
		},
		module: async (id) => {
			const [[row]] = await db.execute("SELECT name FROM modules WHERE id = ?", [id]);
			return row && row.name;
		},
		class: async (id) => {
			const [[row]] = await db.execute("SELECT name, specialty FROM classes WHERE id = ?", [id]);
			return row && `${row.name} ${row.specialty}`;
		},
	};

	// ids grow with time and, unlike created_at (to the second), never tie
	static SORTABLE = { createdAt: "a.id", action: "a.action", actor: "a.actor_name" };

	static SORT_SPEC = { sortable: AuditLog.SORTABLE, defaultSort: "createdAt", defaultOrder: "desc", tieBreaker: "a.id" };

	/** Entries, newest first by default, filtered by action, kind of record, actor, text and dates. */
	static search({ action, entityType, actorId, q, from, to }, options) {
		const pattern = containsPattern(q);
		return findPage(
			`SELECT a.id, a.actor_id, a.actor_name, a.action, a.entity_type, a.entity_id, a.summary, a.ip, a.created_at
			   FROM audit_log a
			  WHERE (a.action = ? OR ? IS NULL)
			    AND (a.entity_type = ? OR ? IS NULL)
			    AND (a.actor_id = ? OR ? IS NULL)
			    AND (a.summary LIKE ? OR a.actor_name LIKE ? OR ? IS NULL)
			    AND (a.created_at >= ? OR ? IS NULL)
			    AND (a.created_at < ? OR ? IS NULL)`,
			[
				action ?? null,
				action ?? null,
				entityType ?? null,
				entityType ?? null,
				actorId ?? null,
				actorId ?? null,
				pattern,
				pattern,
				pattern,
				from ?? null,
				from ?? null,
				to ?? null,
				to ?? null,
			],
			options
		);
	}
}

module.exports = AuditLog;
