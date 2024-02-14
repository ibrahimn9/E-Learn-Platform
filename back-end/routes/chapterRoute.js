const express = require("express");
const { validateIdParams } = require("../validators/common");
const authServices = require("../controllers/authController");
const {createChapter,getAllChapters, deleteChapter} = require("../controllers/chapterController");
const {chapterValidator} =  require("../validators/chapterValidator");
const router = express.Router();
validateIdParams(router);
const { protect, allowedTo } = authServices;
const { requireModuleAccess, moduleOf } = require("../middlewares/access");

router.use(protect);

// /api/v1/teacher/chapter/insert-new-chapter/:moduleId
router.post(
  "/insert-new-chapter/:moduleId",
  allowedTo("teacher"),
  requireModuleAccess(moduleOf.param("moduleId")),
  chapterValidator,
  createChapter
);
// /api/v1/teacher/chapter/:moduleId  (students read the chapters too)
router.get("/:moduleId", requireModuleAccess(moduleOf.param("moduleId")), getAllChapters);
// /api/v1/teacher/chapter/:chapterId
router.delete(
  "/:chapterId",
  allowedTo("teacher"),
  requireModuleAccess(moduleOf.chapter("chapterId")),
  deleteChapter
);

module.exports = router;