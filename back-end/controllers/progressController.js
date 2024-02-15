const asyncHandler = require("express-async-handler");
const courseService = require("../services/courseService");

/**
 * @desc    The module's documents the signed-in student finished
 * @route   GET /api/v1/modules/:moduleId/progress
 * @access  student of the module
 */
const getModuleProgress = asyncHandler(async (req, res) => {
	const documents = await courseService.finishedDocuments(req.user.id, req.params.moduleId);
	res.status(200).json({ data: { documents } });
});

/**
 * @route   PUT /api/v1/documents/:documentId/progress
 * @access  student of the module
 */
const markDocumentFinished = asyncHandler(async (req, res) => {
	await courseService.setDocumentFinished(req.user.id, req.params.documentId, true);
	res.status(204).send();
});

/**
 * @route   DELETE /api/v1/documents/:documentId/progress
 * @access  student of the module
 */
const unmarkDocumentFinished = asyncHandler(async (req, res) => {
	await courseService.setDocumentFinished(req.user.id, req.params.documentId, false);
	res.status(204).send();
});

module.exports = { getModuleProgress, markDocumentFinished, unmarkDocumentFinished };
