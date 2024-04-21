const db = require("../config/database");
const { teacherModuleCondition } = require("../utils/listQuery");

/**
 * The modules a user may search in, as an SQL condition on `column` and
 * its parameters: every module for an admin, those a teacher edits or
 * teaches, those of a student's cohort.
 * @param {string} column
 * @param {{ id: number }} user
 * @param {string} role
 * @returns {[string, unknown[]]}
 */
const moduleScope = (column, user, role) => {
	if (role === "admin") return ["1 = 1", []];
	if (role === "teacher") return [teacherModuleCondition(column), [user.id, user.id]];
	return [
		`${column} IN (SELECT mc.module_id FROM module_cohorts mc
		                JOIN student_profiles sp ON sp.cohort_id = mc.cohort_id
		               WHERE sp.user_id = ?)`,
		[user.id],
	];
};

/**
 * Searches by LIKE pattern, `limit` rows per kind; rows whose title
 * matches come before those matching only in their description.
 */
class Search {
	/**
	 * Modules whose name or description contains the pattern, within `scope`, the name matches first.
	 */
	static modules(pattern, scope, limit) {
		const [condition, params] = scope("m.id");
		return db.query(
			`SELECT m.id, m.name, m.semester, m.description
			   FROM modules m
			  WHERE (m.name LIKE ? OR m.description LIKE ?) AND ${condition}
			  ORDER BY (m.name LIKE ?) DESC, m.name
			  LIMIT ?`,
			[pattern, pattern, ...params, pattern, limit]
		);
	}

	/** Documents whose title, description or chapter title contains the pattern, within `scope`. */
	static documents(pattern, scope, limit) {
		const [condition, params] = scope("c.module_id");
		return db.query(
			`SELECT d.id, d.title, d.description, d.type, c.id AS chapter_id, c.title AS chapter_title,
			        m.id AS module_id, m.name AS module_name
			   FROM documents d
			   JOIN chapters c ON c.id = d.chapter_id
			   JOIN modules m ON m.id = c.module_id
			  WHERE (d.title LIKE ? OR d.description LIKE ? OR c.title LIKE ?) AND ${condition}
			  ORDER BY (d.title LIKE ?) DESC, d.title
			  LIMIT ?`,
			[pattern, pattern, pattern, ...params, pattern, limit]
		);
	}

	/** Videos; students only find those ready to play. */
	static videos(pattern, scope, limit, { readyOnly }) {
		const [condition, params] = scope("v.module_id");
		return db.query(
			`SELECT v.id, v.title, v.description, v.thumbnail, v.duration_seconds, v.status,
			        m.id AS module_id, m.name AS module_name
			   FROM moocs v
			   JOIN modules m ON m.id = v.module_id
			  WHERE (v.title LIKE ? OR v.description LIKE ?) AND ${condition}
			        ${readyOnly ? "AND v.status = 'ready'" : ""}
			  ORDER BY (v.title LIKE ?) DESC, v.title
			  LIMIT ?`,
			[pattern, pattern, ...params, pattern, limit]
		);
	}
}

module.exports = { Search, moduleScope };
