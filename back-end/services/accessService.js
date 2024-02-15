/**
 * Who may access what. Roles alone are not enough: a teacher only manages
 * the modules they edit or teach, a student only reads the modules of
 * their cohort, an admin sees everything.
 */
const Access = require("../models/access.model");
const ApiError = require("../utils/ApiError");

/** @returns {Promise<boolean>} */
const canAccessModule = async (user, role, moduleId) => {
	if (!user || !moduleId) return false;
	if (role === "admin") return true;
	if (role === "teacher") return Access.teacherHasModule(user.id, moduleId);
	if (role === "student") return Access.studentHasModule(user.id, moduleId);
	return false;
};

/** Throws a 403 unless the user may access the module. */
const assertModuleAccess = async (user, role, moduleId, message = "You do not have access to this module") => {
	if (!(await canAccessModule(user, role, moduleId))) throw new ApiError(message, 403);
};

/**
 * May the user read an uploaded file? It must be referenced by a record
 * of a module they can access; a submission only by its author (and the
 * module's teachers).
 * @returns {Promise<"ok"|"missing"|"forbidden">}
 */
const fileAccess = async (user, role, url) => {
	const owner = await Access.fileOwner(url);
	if (!owner) return "missing";
	if (owner.ownerId && role === "student" && owner.ownerId !== user.id) return "forbidden";
	return (await canAccessModule(user, role, owner.moduleId)) ? "ok" : "forbidden";
};

/** The module that owns an entity (chapter, quiz, file...), or undefined. */
const moduleIdOf = (entity, id) => Access.moduleIdOf(entity, id);

module.exports = { canAccessModule, assertModuleAccess, fileAccess, moduleIdOf, ENTITIES: Access.ENTITIES };
