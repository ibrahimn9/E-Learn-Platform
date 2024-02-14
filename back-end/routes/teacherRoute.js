const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../controllers/authController");
const { requireSelf } = require("../middlewares/access");
const { csvUpload } = require("../middlewares/multer");
const {
  uploadTeachers,
  uploadTeacher,
  removeTeacherById,
} = require("../controllers/adminController");
const { getModulesOfTeacher } = require("../controllers/teacherController");
const { fetchQuizByTeacher } = require("../controllers/quizController");
const { uploadValidator, uploadTeacherValidator } = require("../validators/userValidator");

// /api/v1/teachers
const router = validateIdParams(express.Router());
router.use(protect);

// Admins manage teacher accounts
router.post("/", allowedTo("admin"), uploadTeacherValidator, uploadTeacher);
router.post("/import", allowedTo("admin"), csvUpload.single("file"), uploadValidator, uploadTeachers);
router.delete("/:teacherId", allowedTo("admin"), removeTeacherById);

// What a teacher teaches (the teacher themself, or an admin)
router.get("/:teacherId/modules", allowedTo("teacher", "admin"), requireSelf("teacherId"), getModulesOfTeacher);
router.get("/:teacherId/quizzes", allowedTo("teacher", "admin"), requireSelf("teacherId"), fetchQuizByTeacher);

module.exports = router;
