/** Course content: chapters, their documents, and students' progress. */
const Chapter = require("../models/chapter.model");
const Document = require("../models/document.model");
const Progress = require("../models/progress.model");
const groupBy = require("../utils/groupBy");
const ApiError = require("../utils/ApiError");
const { deleteWithFiles } = require("../utils/storedFiles");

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

const deleteDocument = (documentId) =>
	deleteWithFiles("document", documentId, () => Document.deleteById(documentId));

/** Ids of the module's documents the student marked as finished. */
const finishedDocuments = async (studentId, moduleId) => {
	const [rows] = await Progress.finishedDocumentsOfModule(studentId, moduleId);
	return rows.map((row) => row.documentId);
};

const setDocumentFinished = (studentId, documentId, finished) =>
	finished ? Progress.markDocument(studentId, documentId) : Progress.unmarkDocument(studentId, documentId);

module.exports = {
	createChapter,
	chaptersOfModule,
	deleteChapter,
	addDocument,
	deleteDocument,
	finishedDocuments,
	setDocumentFinished,
};
