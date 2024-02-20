const asyncHandler = require("express-async-handler");
const gradebookService = require("../services/gradebookService");

/**
 * @desc    The module's gradebook: each student's quiz scores, assignment
 *          grades and average out of 20. ?format=csv downloads it as a
 *          spreadsheet.
 * @route   GET /api/v1/modules/:moduleId/gradebook
 * @access  teacher of the module, admin
 */
const getGradebook = asyncHandler(async (req, res) => {
	const book = await gradebookService.gradebookOf(req.params.moduleId);
	if (req.query.format === "csv") {
		res
			.status(200)
			.type("text/csv; charset=utf-8")
			.attachment(gradebookService.gradebookFileName(book.module.name))
			.send(gradebookService.gradebookCsv(book));
		return;
	}
	res.status(200).json({ data: book });
});

module.exports = { getGradebook };
