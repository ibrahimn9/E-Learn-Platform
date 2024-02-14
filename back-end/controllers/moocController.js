const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const fs = require("fs");
const ffmpegStatic = require("ffmpeg-static");
const ffmpeg = require("fluent-ffmpeg");
const Mooc = require("../models/mooc.model");
const { canAccessModule } = require("../middlewares/access");
const { IMG_DIR } = require("../middlewares/multer");
const { deleteWithFiles } = require("../utils/storedFiles");
const logger = require("../utils/logger");

// Tell fluent-ffmpeg where it can find FFmpeg
ffmpeg.setFfmpegPath(ffmpegStatic);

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
	if (!req.file) {
		return next(new ApiError("A video file is required (field \"mooc\")", 400));
	}
	if (!videoTitle || !videoDescription || !idModule) {
		discardFile(req.file);
		return next(new ApiError("videoTitle, videoDescription and idModule are required", 400));
	}
	if (!(await canAccessModule(req.user, req.role, idModule))) {
		discardFile(req.file);
		return next(new ApiError("You do not have access to this module", 403));
	}

	const videoFileName = req.file.filename;
	const videoUrl = `/videos/${videoFileName}`;

	const mooc = new Mooc(videoTitle, videoDescription, videoUrl, idModule);
	// on failure the error middleware deletes the uploaded video
	const [{ insertId: moocId }] = await mooc.save();

	// Extract a thumbnail in the background and record it once written
	const thumbnailName = `${videoFileName}.png`;
	ffmpeg(req.file.path)
		.screenshots({
			timestamps: ["10%"],
			filename: thumbnailName,
			folder: IMG_DIR,
			size: "720x?",
		})
		.on("end", () => {
			Mooc.setThumbnail(moocId, `/img/${thumbnailName}`).catch((err) =>
				logger.error({ err, moocId }, "Saving the thumbnail URL failed")
			);
		})
		.on("error", (err) => {
			logger.warn({ err, moocId }, "Thumbnail generation failed");
		});

	res.status(201).json({ message: "Video uploaded successfully", videoUrl });
});

const getAllMooc = asyncHandler(async (req, res, next) => {
	const { title, description } = req.query;
	const [result] = await Mooc.fetchAll(title, description);
	if (!result) {
		return next(new ApiError("there is no Mooc", 404));
	}
	res.status(200).json({ data: result });
});

const getMoocByModule = asyncHandler(async (req, res, next) => {
	const [result] = await Mooc.fetchByModuleId(req.params.idModule);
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
	res.status(200).json({ message: "Mooc Updated" });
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
