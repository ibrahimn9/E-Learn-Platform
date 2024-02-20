const asyncHandler = require("express-async-handler");
const courseService = require("../services/courseService");

/**
 * @desc    What the signed-in student finished in a module: the ids of the
 *          documents, the position reached in each video, and the totals
 * @route   GET /api/v1/modules/:moduleId/progress
 * @access  student of the module
 */
const getModuleProgress = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await courseService.moduleProgress(req.user.id, req.params.moduleId) });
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

/**
 * @desc    Saves where the student is in a video ({ position, completed? })
 * @route   PUT /api/v1/moocs/:moocId/progress
 * @access  student of the module
 */
const saveVideoProgress = asyncHandler(async (req, res) => {
	const data = await courseService.saveVideoProgress(req.user.id, req.params.moocId, req.body);
	res.status(200).json({ data });
});

module.exports = { getModuleProgress, markDocumentFinished, unmarkDocumentFinished, saveVideoProgress };
