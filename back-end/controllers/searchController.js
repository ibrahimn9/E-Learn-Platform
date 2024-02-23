const asyncHandler = require("express-async-handler");
const searchService = require("../services/searchService");

/**
 * @desc    Modules, documents and videos whose title or description
 *          contains `q`, among those the user can open (10 of each kind,
 *          `more` when there are others)
 * @route   GET /api/v1/search?q=normal+forms
 * @access  signed in
 */
const search = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await searchService.search(String(req.query.q), req.user, req.role) });
});

module.exports = { search };
