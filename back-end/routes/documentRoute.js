const express = require("express");
const { validateIdParams } = require("../validators/common");
const authServices = require("../controllers/authController");
const {addNewDocument, deleteDocument, getCount} = require("../controllers/documentController");
const {documentValidator} =  require("../validators/documentValidator");
const router = express.Router();
validateIdParams(router);
const { upload } = require("../middlewares/multer");

const { protect, allowedTo } = authServices;
const { requireModuleAccess, moduleOf } = require("../middlewares/access");

router.use(protect);

// /api/v1/teacher/document/counts
router.get("/counts", allowedTo("admin"), getCount);
// /api/v1/teacher/document/insert-new-document/:chapterId
router.post(
  "/insert-new-document/:chapterId",
  allowedTo("teacher"),
  requireModuleAccess(moduleOf.chapter("chapterId")),
  upload.single("file"),
  documentValidator,
  addNewDocument
);
// /api/v1/teacher/document/:documentId
router.delete(
  "/:documentId",
  allowedTo("teacher"),
  requireModuleAccess(moduleOf.document("documentId")),
  deleteDocument
);


module.exports = router;