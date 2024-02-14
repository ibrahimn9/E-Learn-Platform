const asyncHandler = require("express-async-handler");
const Progress = require("../models/progress.model");

/**-----------------------------------------------
 * @desc    Finished documents of a module for the current student
 * @route   GET /api/v1/progress/module/:moduleId
 * @access  Student with access to the module
------------------------------------------------*/
const getModuleProgress = asyncHandler(async (req, res) => {
	const [rows] = await Progress.finishedDocumentsOfModule(req.user.id, req.params.moduleId);
	res.status(200).json({ data: { documents: rows.map((row) => row.documentId) } });
});

/**-----------------------------------------------
 * @desc    Mark a document as finished
 * @route   PUT /api/v1/progress/documents/:documentId
 * @access  Student with access to the document's module
------------------------------------------------*/
const markDocumentFinished = asyncHandler(async (req, res) => {
	await Progress.markDocument(req.user.id, req.params.documentId);
	res.status(204).send();
});

/**-----------------------------------------------
 * @desc    Mark a document as not finished
 * @route   DELETE /api/v1/progress/documents/:documentId
 * @access  Student with access to the document's module
------------------------------------------------*/
const unmarkDocumentFinished = asyncHandler(async (req, res) => {
	await Progress.unmarkDocument(req.user.id, req.params.documentId);
	res.status(204).send();
});

module.exports = { getModuleProgress, markDocumentFinished, unmarkDocumentFinished };
