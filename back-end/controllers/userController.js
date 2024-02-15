const asyncHandler = require("express-async-handler");
const accountService = require("../services/accountService");
const User = require("../models/user.model");
const { listOptions } = require("../utils/listQuery");

/**
 * @desc    The admin's user directory (students and teachers), searchable
 *          and paginated. role=editor lists module editors instead.
 * @route   GET /api/v1/users?role=&name=&email=
 * @access  admin
 */
const listUsers = asyncHandler(async (req, res) => {
	const { rows, meta } = await accountService.directory(
		req.query,
		listOptions(req.query, User.SORT_SPEC),
		req.user.id
	);
	res.status(200).json(meta ? { data: rows, meta } : { data: rows });
});

/**
 * @desc    One student or teacher; when `role` is given it must match
 * @route   GET /api/v1/users/:userId?role=
 * @access  admin
 */
const getUser = asyncHandler(async (req, res) => {
	const user = await accountService.getAccount(req.params.userId, req.query.role, req.user.id);
	res.status(200).json({ data: user, role: user.role });
});

module.exports = { listUsers, getUser };
