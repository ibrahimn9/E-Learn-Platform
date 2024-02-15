const asyncHandler = require("express-async-handler");
const { listOptions } = require("../utils/listQuery");
const ApiError = require("../utils/ApiError");
const fs = require("fs");
const Mooc = require("../models/mooc.model");
const { canAccessModule } = require("../middlewares/access");
const { enqueue } = require("../jobs/queue");
const { deleteWithFiles } = require("../utils/storedFiles");

/** Removes an uploaded file that will not be kept. */
const discardFile = (file) => {
	if (file) fs.promises.unlink(file.path).catch(() => {});
};

/**-----------------------------------------------
 * @desc    Upload a MOOC video (multipart field "mooc")
 * @route   /api/v1/moocs/upload
 * @method  POST
 * @access  Teacher of the module
------------------------------------------------*/
const uploadMooc = asyncHandler(async (req, res, next) => {
	const { videoTitle, videoDescription, idModule } = req.body;
	if (!(await canAccessModule(req.user, req.role, idModule))) {
		discardFile(req.file);
		return next(new ApiError("You do not have access to this module", 403));
	}

	const mooc = new Mooc(videoTitle, videoDescription, `/videos/${req.file.filename}`, idModule);
	// on failure the error middleware deletes the uploaded video
	const [{ insertId: moocId }] = await mooc.save("processing");

	// Transcoding and the thumbnail run in the background: the teacher does
	// not wait for them, the video shows as "processing" until it is ready
	await enqueue("process-video", { moocId, filename: req.file.filename });

	res.status(202).json({
		message: "Video uploaded, it will be available once processed",
		data: { id: moocId, status: "processing" },
	});
});

const getAllMooc = asyncHandler(async (req, res, next) => {
	const { title, description, moduleId } = req.query;
	const { rows, meta } = await Mooc.search(
		// a teacher only lists the videos of the modules they work on
		{ title, description, moduleId, teacherId: req.role === "teacher" ? req.user.id : null },
		listOptions(req.query, Mooc.SORT_SPEC)
	);
	res.status(200).json({ data: rows, meta });
});

const getMoocByModule = asyncHandler(async (req, res, next) => {
	// students only see the videos that are ready to play
	const [result] = await Mooc.fetchByModuleId(req.params.moduleId, {
		onlyReady: req.role === "student",
	});
	if (!result) {
		return next(new ApiError("there is no Mooc", 404));
	}
	res.status(200).json({ data: result });
});

const getMoocById = asyncHandler(async (req, res, next) => {
	const { moocId } = req.params;
	const [[result]] = await Mooc.findById(moocId);
	if (!result) {
		return next(new ApiError(`There is no result for this request`, 400));
	}
	res.status(200).json({ data: result });
});
const updateMooc = asyncHandler(async (req, res, next) => {
	const [[document]] = await Mooc.findById(req.params.moocId);
	if (!document) {
		return next(new ApiError(`No Mooc for this id ${req.params.moocId}`, 404));
	}
	const { title, description } = req.body;
	await Mooc.updateMooc(title, description, req.params.moocId);
	res.status(200).json({ message: "Video updated successfully" });
});

const deleteMooc = asyncHandler(async (req, res, next) => {
	const [[document]] = await Mooc.findById(req.params.moocId);
	if (!document) {
		return next(new ApiError(`No mooc for this id ${req.params.moocId}`, 404));
	}
	await deleteWithFiles("mooc", req.params.moocId, () => Mooc.deleteById(req.params.moocId));
	res.status(204).send();
});
module.exports = {
	uploadMooc,
	getMoocById,
	getAllMooc,
	updateMooc,
	deleteMooc,
	getMoocByModule,
};
