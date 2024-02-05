const { check } = require("express-validator");
const validatorMiddleware = require("../../middlewares/validator");
const { passwordValidator } = require("../passwordPolicy");

exports.resetPasswordValidator = [
	check("newPassword")
		.notEmpty()
		.withMessage("Password is required")
		.custom(passwordValidator),
	validatorMiddleware,
];
