const express = require("express");
const authServices = require("../controllers/authController");
const {addNewDocument, deleteDocument, getCount} = require("../controllers/documentController");
const {documentValidator} =  require("../utils/validator/documentValidator");
const router = express.Router();
const { upload } = require("../middlewares/multer");

const { protect, allowedTo } = authServices;

router.use(protect);

// /api/v1/teacher/document/counts
router.get("/counts", allowedTo("admin"), getCount);
// /api/v1/teacher/document/insert-new-document/:chapterId
router.post(
  "/insert-new-document/:chapterId",
  allowedTo("teacher"),
  upload.single("file"),
  documentValidator,
  addNewDocument
);
// /api/v1/teacher/document/:documentId
router.delete("/:documentId", allowedTo("teacher"), deleteDocument);


module.exports = router;