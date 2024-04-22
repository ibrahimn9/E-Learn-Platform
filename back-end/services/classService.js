/** Classes (a level such as 2CS, with an optional specialty). */
const Class = require("../models/class.model");
const ApiError = require("../utils/ApiError");

/** The class with this id. 404 when there is none. */
const getClass = async (id) => {
	const [[found]] = await Class.findById(id);
	if (!found) throw new ApiError(`No class for this id ${id}`, 404);
	return found;
};

/**
 * Classes matching a name and specialty; a missing filter matches all.
 * @param {Record<string, any>} filters  query string fields (validated by the route)
 */
const listClasses = async ({ className, specialty }) => {
	const [rows] = await Class.findByName(className, specialty);
	return rows;
};

/** Class names are stored upper-case. */
const createClass = async ({ className, specialty }) => {
	try {
		await new Class(className.toUpperCase(), specialty).save();
	} catch (err) {
		if (err.code === "ER_DUP_ENTRY") {
			throw new ApiError("This class and specialty already exist", 409);
		}
		throw err;
	}
};

/** Renames the specialty of a class. 404 when the class does not exist. */
const updateSpecialty = async (id, specialty) => {
	await getClass(id);
	await Class.updateSpecialty(specialty, id);
};

/** Deletes a class. 404 when it does not exist. */
const deleteClass = async (id) => {
	await getClass(id);
	await Class.deleteById(id);
};

/** The class matching a name and specialty, or a 400 (used by filters and forms). */
const findClassByName = async (className, specialty) => {
	const [[found]] = await Class.findByName(className.toUpperCase(), specialty);
	if (!found) throw new ApiError("there is no class with this name", 400);
	return found;
};

module.exports = { getClass, listClasses, createClass, updateSpecialty, deleteClass, findClassByName };
