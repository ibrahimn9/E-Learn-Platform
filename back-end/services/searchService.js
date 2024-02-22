/** Search across the modules, documents and videos a user can open. */
const { Search, moduleScope } = require("../models/search.model");
const { containsPattern } = require("../utils/sqlLike");

/** Results of each kind; one more is fetched to know whether there are others. */
const PER_KIND = 10;
const MIN_LENGTH = 2;
const MAX_LENGTH = 100;

/** `rows` cut to PER_KIND, with whether some were left out. */
const page = (rows) => ({ items: rows.slice(0, PER_KIND), more: rows.length > PER_KIND });

/**
 * @param {string} text  what the user typed
 * @returns {Promise<{ query: string, modules: object, documents: object, videos: object }>}
 */
const search = async (text, user, role) => {
	const query = String(text).trim();
	const pattern = containsPattern(query);
	const scope = (column) => moduleScope(column, user, role);
	const [[modules], [documents], [videos]] = await Promise.all([
		Search.modules(pattern, scope, PER_KIND + 1),
		Search.documents(pattern, scope, PER_KIND + 1),
		Search.videos(pattern, scope, PER_KIND + 1, { readyOnly: role === "student" }),
	]);
	return { query, modules: page(modules), documents: page(documents), videos: page(videos) };
};

module.exports = { search, PER_KIND, MIN_LENGTH, MAX_LENGTH };
