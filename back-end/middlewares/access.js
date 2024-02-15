/**
 * Access-control middlewares. They resolve the module a request is about
 * and apply the rules of services/accessService.js.
 */
const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const { canAccessModule, moduleIdOf, ENTITIES } = require("../services/accessService");

/**
 * Resolvers: (req) => Promise<moduleId | undefined>.
 * moduleOf.param("moduleId") and moduleOf.body("moduleId") read the id from
 * the request; moduleOf.quiz("quizId"), moduleOf.chapter("chapterId")...
 * find the module that owns the entity named by the route parameter.
 */
const moduleOf = {
	param: (name) => async (req) => req.params[name],
	body: (...names) => async (req) =>
		names.map((name) => req.body && req.body[name]).find(Boolean),
};
for (const entity of ENTITIES) {
	moduleOf[entity] = (name) => (req) => moduleIdOf(entity, req.params[name]);
}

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

module.exports = { requireModuleAccess, requireSelf, moduleOf };
