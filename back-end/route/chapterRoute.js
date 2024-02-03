const express = require("express");
const authServices = require("../controllers/authController");
const {createChapter,getAllChapters, deleteChapter} = require("../controllers/chapterController");
const {chapterValidator} =  require("../utils/validator/chapterValidator");
const router = express.Router();
const { protect, allowedTo } = authServices;

router.use(protect);

// /api/v1/teacher/chapter/insert-new-chapter/:moduleId
router.post(
  "/insert-new-chapter/:moduleId",
  allowedTo("teacher"),
  chapterValidator,
  createChapter
);
// /api/v1/teacher/chapter/:moduleId  (students read the chapters too)
router.get("/:moduleId", getAllChapters);
// /api/v1/teacher/chapter/:chapterId
router.delete("/:chapterId", allowedTo("teacher"), deleteChapter);

module.exports = router;