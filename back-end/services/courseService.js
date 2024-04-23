/** Course content: chapters, their documents, and students' progress. */
const Chapter = require("../models/chapter.model");
const Document = require("../models/document.model");
const Progress = require("../models/progress.model");
const Mooc = require("../models/mooc.model");
const groupBy = require("../utils/groupBy");
const ApiError = require("../utils/ApiError");
const { deleteWithFiles } = require("../utils/storedFiles");

/** Adds a chapter to a module. */
const createChapter = async (moduleId, { title, description }) => {
	await new Chapter(title, description, moduleId).save();
};

/** The chapters of a module, each with its documents (2 queries). */
const chaptersOfModule = async (moduleId) => {
	const [chapters] = await Chapter.getAllByModuleId(moduleId);
	const [documents] = await Document.getAllDocumentsForChapters(chapters.map((c) => c.id));
	const byChapter = groupBy(documents, "chapterId");
	for (const chapter of chapters) chapter.documents = byChapter.get(chapter.id) || [];
	return chapters;
};

/** Its documents are deleted by the FK cascade; their files too. */
const deleteChapter = (chapterId) =>
	deleteWithFiles("chapter", chapterId, () => Chapter.deleteById(chapterId));

/** Records a document whose file the upload middleware already stored. */
const addDocument = async (chapterId, { title, description, type }, file) => {
	if (!file) throw new ApiError("No file provided", 400);
	await new Document(title, description, type, `/uploads/${file.filename}`, chapterId).save();
};

/** Deletes a document and its stored files. */
const deleteDocument = (documentId) =>
	deleteWithFiles("document", documentId, () => Document.deleteById(documentId));

/** Ids of the module's documents the student marked as finished. */
const finishedDocuments = async (studentId, moduleId) => {
	const [rows] = await Progress.finishedDocumentsOfModule(studentId, moduleId);
	return rows.map((row) => row.documentId);
};

/** Marks a document as finished for a student, or clears the mark when `finished` is false. */
const setDocumentFinished = (studentId, documentId, finished) =>
	finished ? Progress.markDocument(studentId, documentId) : Progress.unmarkDocument(studentId, documentId);

/** A video counts as watched once the student reached this share of it. */
const WATCHED_SHARE = 0.9;

/**
 * Finished and total items of a module from the counts of
 * Progress.summaryOfModules; `percent` is rounded down, so 100 means all.
 */
const progressSummary = (row) => {
	const documents = { finished: Number(row?.documentsFinished ?? 0), total: Number(row?.documents ?? 0) };
	const videos = { finished: Number(row?.videosFinished ?? 0), total: Number(row?.videos ?? 0) };
	const finished = documents.finished + videos.finished;
	const total = documents.total + videos.total;
	return {
		documents,
		videos,
		finished,
		total,
		percent: total ? Math.floor((finished * 100) / total) : 0,
	};
};

/** What the student finished in a module: document ids, video positions and the totals. */
const moduleProgress = async (studentId, moduleId) => {
	const [[documents], [videos], [[summary]]] = await Promise.all([
		Progress.finishedDocumentsOfModule(studentId, moduleId),
		Progress.videosOfModule(studentId, moduleId),
		Progress.summaryOfModules(studentId, [Number(moduleId)]),
	]);
	return {
		documents: documents.map((row) => row.documentId),
		videos: videos.map((row) => ({
			moocId: row.moocId,
			position: row.positionSeconds,
			completed: row.completedAt !== null,
		})),
		summary: progressSummary(summary),
	};
};

/** Adds `progress` (see progressSummary) to each module of a student. */
const withProgress = async (studentId, modules) => {
	const [rows] = await Progress.summaryOfModules(
		studentId,
		modules.map((module) => module.id)
	);
	const byModule = new Map(rows.map((row) => [row.moduleId, row]));
	return modules.map((module) => ({ ...module, progress: progressSummary(byModule.get(module.id)) }));
};

/**
 * Records where the student is in a video. It counts as watched when they
 * say so (the video ended) or reach WATCHED_SHARE of its duration.
 */
const saveVideoProgress = async (studentId, moocId, { position, completed = false }) => {
	const [[mooc]] = await Mooc.findById(moocId);
	if (!mooc) throw new ApiError("MOOC not found", 404);
	if (mooc.status !== "ready") throw new ApiError("This video is not ready yet", 409);
	const duration = mooc.durationSeconds;
	const seconds = Math.max(0, Math.floor(duration ? Math.min(position, duration) : position));
	const watched = Boolean(completed) || (duration > 0 && seconds >= duration * WATCHED_SHARE);
	await Progress.saveVideo(studentId, moocId, seconds, watched);
	return { moocId: Number(moocId), position: seconds, completed: watched };
};

module.exports = {
	createChapter,
	chaptersOfModule,
	deleteChapter,
	addDocument,
	deleteDocument,
	finishedDocuments,
	setDocumentFinished,
	progressSummary,
	moduleProgress,
	withProgress,
	saveVideoProgress,
	WATCHED_SHARE,
};
