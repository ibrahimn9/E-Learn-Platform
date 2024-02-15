const asyncHandler = require("express-async-handler");
const moocService = require("../services/moocService");
const Mooc = require("../models/mooc.model");
const { listOptions } = require("../utils/listQuery");

/**
 * @desc    Upload a video (multipart: mooc, videoTitle, videoDescription, moduleId).
 *          It is processed in the background: 202, status "processing".
 * @route   POST /api/v1/moocs
 * @access  teacher of the module
 */
const uploadMooc = asyncHandler(async (req, res) => {
	const id = await moocService.uploadMooc(req.body, req.file, req.user, req.role);
	res.status(202).json({
		message: "Video uploaded, it will be available once processed",
		data: { id, status: "processing" },
	});
});

/**
 * @desc    Search videos by title, description and module (paginated)
 * @route   GET /api/v1/moocs?title=&description=&moduleId=
 * @access  admin, teacher (their modules)
 */
const searchMoocs = asyncHandler(async (req, res) => {
	const { rows, meta } = await moocService.searchMoocs(
		req.query,
		listOptions(req.query, Mooc.SORT_SPEC),
		req.user,
		req.role
	);
	res.status(200).json({ data: rows, meta });
});

/**
 * @desc    The videos of a module (students: only the ready ones)
 * @route   GET /api/v1/modules/:moduleId/moocs
 * @access  users with access to the module
 */
const listModuleMoocs = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await moocService.moocsOfModule(req.params.moduleId, req.role) });
});

/**
 * @route   GET /api/v1/moocs/:moocId
 * @access  users with access to the module
 */
const getMooc = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await moocService.getMooc(req.params.moocId) });
});

/**
 * @route   PUT /api/v1/moocs/:moocId
 * @access  teacher of the module
 */
const updateMooc = asyncHandler(async (req, res) => {
	await moocService.updateMooc(req.params.moocId, req.body);
	res.status(200).json({ message: "Video updated successfully" });
});

/**
 * @route   DELETE /api/v1/moocs/:moocId
 * @access  teacher of the module
 */
const deleteMooc = asyncHandler(async (req, res) => {
	await moocService.deleteMooc(req.params.moocId);
	res.status(204).send();
});

module.exports = { uploadMooc, searchMoocs, listModuleMoocs, getMooc, updateMooc, deleteMooc };
