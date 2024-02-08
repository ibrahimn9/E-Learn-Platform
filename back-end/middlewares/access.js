/**
 * Ownership / access-control helpers.
 *
 * Roles alone are not enough: a teacher may only manage content of the
 * modules they teach, and a student may only read the modules of their
 * cohort. These middlewares resolve the module an entity belongs to and
 * check that the authenticated user is attached to it.
 */
const asyncHandler = require("express-async-handler");
const db = require("../config/database");
const ApiError = require("../utils/ApiError");
const { quizIdFrom } = require("./quizId");

/** Returns true when the user may access the given module. */
const canAccessModule = async (user, role, moduleId) => {
	if (!user || !moduleId) return false;
	if (role === "admin") return true;
	if (role === "teacher") {
		const [rows] = await db.execute(
			`SELECT 1 FROM modules m
			 LEFT JOIN module_teacher_association mta
			   ON mta.idModule = m.id AND mta.idTeacher = ?
			 WHERE m.id = ? AND (m.idEditor = ? OR mta.idTeacher IS NOT NULL)
			 LIMIT 1`,
			[user.id, moduleId, user.id]
		);
		return rows.length > 0;
	}
	if (role === "student") {
		const [rows] = await db.execute(
			`SELECT 1 FROM module_cohorte_association mca
			 JOIN students s ON s.idCohorte = mca.idCohorte
			 WHERE s.id = ? AND mca.idModule = ?
			 LIMIT 1`,
			[user.id, moduleId]
		);
		return rows.length > 0;
	}
	return false;
};

const firstValue = async (sql, params) => {
	const [rows] = await db.execute(sql, params);
	return rows[0] ? Object.values(rows[0])[0] : undefined;
};

/**
 * Resolvers: (req) => Promise<moduleId | undefined>.
 * Each one finds the module that owns the entity referenced by the request.
 */
const moduleOf = {
	param: (name) => async (req) => req.params[name],
	body: (...names) => async (req) =>
		names.map((name) => req.body && req.body[name]).find(Boolean),
	chapter: (name) => (req) =>
		firstValue("SELECT idModule FROM chapters WHERE id = ?", [req.params[name]]),
	document: (name) => (req) =>
		firstValue(
			"SELECT c.idModule FROM documents d JOIN chapters c ON c.id = d.idChapter WHERE d.id = ?",
			[req.params[name]]
		),
	quiz: (name) => (req) =>
		firstValue("SELECT moduleId FROM quizzes WHERE id = ?", [
			req.params[name] || quizIdFrom(req),
		]),
	question: (name) => (req) =>
		firstValue(
			"SELECT q.moduleId FROM questions qu JOIN quizzes q ON q.id = qu.quizId WHERE qu.id = ?",
			[req.params[name]]
		),
	assignment: (name) => (req) =>
		firstValue("SELECT moduleId FROM assignments WHERE id = ?", [req.params[name]]),
	mooc: (name) => (req) =>
		firstValue("SELECT idModule FROM moocs WHERE id = ?", [req.params[name]]),
	resource: (name) => (req) =>
		firstValue("SELECT idModule FROM resources WHERE id = ?", [req.params[name]]),
};

/**
 * Middleware factory: resolves the module with `resolver` and rejects the
 * request unless the current user can access it. Must run after protect.
 */
const requireModuleAccess = (resolver) =>
	asyncHandler(async (req, res, next) => {
		const moduleId = await resolver(req);
		if (!moduleId) {
			return next(new ApiError("Resource not found", 404));
		}
		if (!(await canAccessModule(req.user, req.role, moduleId))) {
			return next(new ApiError("You do not have access to this module", 403));
		}
		req.moduleId = Number(moduleId);
		next();
	});

/**
 * Middleware factory: the route parameter must be the id of the current
 * user (admins are allowed through).
 */
const requireSelf = (paramName) => (req, res, next) => {
	if (req.role === "admin" || String(req.params[paramName]) === String(req.user.id)) {
		return next();
	}
	return next(new ApiError("You can only access your own data", 403));
};

module.exports = { canAccessModule, requireModuleAccess, requireSelf, moduleOf };
