const asyncHandler = require("express-async-handler");
const courseService = require("../services/courseService");

/**
 * @route   POST /api/v1/modules/:moduleId/chapters
 * @access  teacher of the module
 */
const createChapter = asyncHandler(async (req, res) => {
	await courseService.createChapter(req.params.moduleId, req.body);
	res.status(201).json({ message: "Chapter created successfully" });
});

/**
 * @desc    The chapters of a module with their documents
 * @route   GET /api/v1/modules/:moduleId/chapters
 * @access  users with access to the module
 */
const listChapters = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await courseService.chaptersOfModule(req.params.moduleId) });
});

/**
 * @desc    Delete a chapter, its documents and their files
 * @route   DELETE /api/v1/chapters/:chapterId
 * @access  teacher of the module
 */
const deleteChapter = asyncHandler(async (req, res) => {
	await courseService.deleteChapter(req.params.chapterId);
	res.status(204).send();
});

module.exports = { createChapter, listChapters, deleteChapter };
