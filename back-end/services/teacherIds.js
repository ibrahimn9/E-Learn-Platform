const Teacher = require("../models/teacher.model");
const ApiError = require("../utils/ApiError");

/**
 * Throws a 400 unless every id is a teacher account. Links such as
 * module_teachers reference users, so the database alone cannot tell a
 * teacher from a student.
 */
const assertTeachers = async (ids = []) => {
	const unique = [...new Set(ids.map(Number))];
	const found = await Teacher.existingIds(unique);
	const missing = unique.filter((id) => !found.has(id));
	if (missing.length) {
		throw new ApiError(`These ids are not teachers: ${missing.join(", ")}`, 400);
	}
	return unique;
};

module.exports = { assertTeachers };
