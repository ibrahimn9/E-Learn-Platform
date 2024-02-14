const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { upload } = require("../middlewares/multer");
const { deleteChapter } = require("../controllers/chapterController");
const { addNewDocument } = require("../controllers/documentController");
const { documentValidator } = require("../validators/documentValidator");

// /api/v1/chapters (teachers of the chapter's module)
const router = validateIdParams(express.Router());
router.use(protect, allowedTo("teacher"));

const chapterAccess = requireModuleAccess(moduleOf.chapter("chapterId"));

router.delete("/:chapterId", chapterAccess, deleteChapter);
router.post(
  "/:chapterId/documents",
  chapterAccess,
  upload.single("file"),
  documentValidator,
  addNewDocument
);

module.exports = router;
