// Fields the middlewares add to every authenticated request.
import "express";

declare global {
	namespace Express {
		interface Request {
			/** Public fields of the signed-in account (middlewares/auth.js). */
			user?: import("../models/user.model").SessionUser;
			/** Role of the signed-in account, read from the database. */
			role?: import("../models/user.model").Role;
			/** Module the request is about, once access was checked (middlewares/access.js). */
			moduleId?: number;
		}
	}
}
