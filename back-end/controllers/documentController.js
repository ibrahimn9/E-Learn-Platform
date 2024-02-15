const asyncHandler = require("express-async-handler");
const courseService = require("../services/courseService");

/**
 * @desc    Add a document to a chapter (multipart: file, title, description, type)
 * @route   POST /api/v1/chapters/:chapterId/documents
 * @access  teacher of the module
 */
const addDocument = asyncHandler(async (req, res) => {
	await courseService.addDocument(req.params.chapterId, req.body, req.file);
	res.status(201).json({ message: "Document added successfully" });
});

/**
 * @route   DELETE /api/v1/documents/:documentId
 * @access  teacher of the module
 */
const deleteDocument = asyncHandler(async (req, res) => {
	await courseService.deleteDocument(req.params.documentId);
	res.status(204).send();
});

module.exports = { addDocument, deleteDocument };
