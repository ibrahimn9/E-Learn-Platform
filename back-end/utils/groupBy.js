/**
 * Group rows into a Map keyed by `row[key]`.
 * Used with one `WHERE id IN (...)` query instead of a query per parent row.
 */
const groupBy = (rows, key) => {
	const groups = new Map();
	for (const row of rows) {
		const value = row[key];
		if (!groups.has(value)) groups.set(value, []);
		groups.get(value).push(row);
	}
	return groups;
};

module.exports = groupBy;
