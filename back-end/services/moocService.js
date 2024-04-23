/** MOOC videos: upload, background processing, listing. */
const Mooc = require("../models/mooc.model");
const ApiError = require("../utils/ApiError");
const { enqueue } = require("../jobs/queue");
const { deleteWithFiles } = require("../utils/storedFiles");
const { assertModuleAccess } = require("./accessService");

/** The MOOC with this id. 404 when there is none. */
const getMooc = async (id) => {
	const [[mooc]] = await Mooc.findById(id);
	if (!mooc) throw new ApiError(`No mooc for this id ${id}`, 404);
	return mooc;
};

/**
 * Records an uploaded video as "processing" and queues the transcoding
 * and the thumbnail; the teacher does not wait for them.
 * @returns {Promise<number>} the MOOC id
 */
const uploadMooc = async ({ videoTitle, videoDescription, moduleId }, file, user, role) => {
	if (!file) throw new ApiError("A video file is required", 400);
	await assertModuleAccess(user, role, moduleId);
	const mooc = new Mooc(videoTitle, videoDescription, `/videos/${file.filename}`, moduleId);
	const [{ insertId: moocId }] = await mooc.save("processing");
	await enqueue("process-video", { moocId, filename: file.filename });
	return moocId;
};

/**
 * Videos by title, description and module; a teacher only sees their modules'.
 * @param {Record<string, any>} filters  query string fields (validated by the route)
 */
const searchMoocs = ({ title, description, moduleId }, listOptions, user, role) =>
	Mooc.search(
		{ title, description, moduleId, teacherId: role === "teacher" ? user.id : null },
		listOptions
	);

/** The videos of a module; students only see the ones ready to play. */
const moocsOfModule = async (moduleId, role) => {
	const [rows] = await Mooc.fetchByModuleId(moduleId, { onlyReady: role === "student" });
	return rows;
};

/** Changes the title and description of a MOOC. 404 when it does not exist. */
const updateMooc = async (id, { title, description }) => {
	await getMooc(id);
	await Mooc.updateMooc(title, description, id);
};

/** The video and its thumbnail files go with it. */
const deleteMooc = async (id) => {
	await getMooc(id);
	await deleteWithFiles("mooc", id, () => Mooc.deleteById(id));
};

module.exports = { getMooc, uploadMooc, searchMoocs, moocsOfModule, updateMooc, deleteMooc };
