const ApiError = require("../utils/ApiError.js");
const asyncHandler = require("express-async-handler");
const Document = require("../models/document.model.js");
const db = require("../config/database");
const { deleteWithFiles } = require("../utils/storedFiles");
/**-----------------------------------------------
 * @desc    insert new document
 * @route   /api/v1/teacher/document/insert-new-document/:chapterId
 * @method  POST
 * @access  Teacher
------------------------------------------------*/

const addNewDocument = asyncHandler(async (req, res, next) => {
  const file = req.file;
  const { chapterId } = req.params;
  const { title, description, type } = req.body;

  // Ensure file is provided
  if (!file) {
    return next(new ApiError("No file provided", 400));
  }

  // multer already stored the file under a safe, unique name
  const fileName = file.filename;

  // Save the document with the local file path
  const document = new Document(
    title,
    description,
    type,
    `/uploads/${fileName}`,  // Save relative file path in database
    chapterId
  );

  // on failure the error middleware deletes the uploaded file
  await document.save();
  return res.status(201).json({ message: "Document added successfully" });
});


const deleteDocument = asyncHandler(async (req, res, next) => {
  const { documentId } = req.params;
  await deleteWithFiles("document", documentId, () => Document.deleteById(documentId));
  res.status(204).send();
});


const getCount = asyncHandler(async (req, res, next) => {
  const [[documentsCount]] = await db.query("SELECT COUNT(*) as count FROM documents");
  const [[resourcesCount]] = await db.query("SELECT COUNT(*) as count FROM resources");
  res.status(200).json({
    data: { documentsCount: documentsCount.count, resourcesCount: resourcesCount.count },
  });
});

module.exports = {
  addNewDocument,
  deleteDocument,
  getCount
};
