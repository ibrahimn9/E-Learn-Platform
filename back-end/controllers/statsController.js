const asyncHandler = require("express-async-handler");
const Stats = require("../models/stats.model");

/**
 * @desc    Platform counters for the admin dashboard
 * @route   GET /api/v1/stats
 * @access  admin
 */
const getStats = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await Stats.counts() });
});

module.exports = { getStats };
