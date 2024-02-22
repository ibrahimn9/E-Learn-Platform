const asyncHandler = require("express-async-handler");
const statsService = require("../services/statsService");

/**
 * @desc    The admin dashboard: accounts, content, students by class and
 *          the activity of the last weeks
 * @route   GET /api/v1/stats
 * @access  admin
 */
const getStats = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await statsService.adminDashboard() });
});

/**
 * @desc    A teacher's dashboard: their modules' figures, the work waiting
 *          for a grade and the deadlines coming up
 * @route   GET /api/v1/teachers/:teacherId/dashboard
 * @access  the teacher, admin
 */
const getTeacherDashboard = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await statsService.teacherDashboard(Number(req.params.teacherId)) });
});

module.exports = { getStats, getTeacherDashboard };
