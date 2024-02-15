const db = require("../config/database");

/** Platform-wide counters for the admin dashboard. */
class Stats {
	static async counts() {
		const [[row]] = await db.query(
			`SELECT (SELECT COUNT(*) FROM documents) AS documents_count,
			        (SELECT COUNT(*) FROM resources) AS resources_count`
		);
		return row;
	}
}

module.exports = Stats;
