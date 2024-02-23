const express = require("express");
const { audited, describe } = require("../middlewares/audit");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { requireSelf } = require("../middlewares/access");
const { csvUpload } = require("../middlewares/multer");
const {
  createTeacher,
  importTeachers,
  deleteTeacher,
  listTeacherModules,
} = require("../controllers/teacherController");
const { listTeacherQuizzes } = require("../controllers/quizController");
const { getTeacherDashboard } = require("../controllers/statsController");
const { uploadValidator, uploadTeacherValidator } = require("../validators/userValidator");

// /api/v1/teachers
const router = validateIdParams(express.Router());
router.use(protect);

// Admins manage teacher accounts
router.post(
  "/",
  allowedTo("admin"),
  uploadTeacherValidator,
  audited("teacher.create", { entityType: "teacher", describe: describe.created("teacher") }),
  createTeacher
);
router.post(
  "/import",
  allowedTo("admin"),
  csvUpload.single("file"),
  uploadValidator,
  audited("teacher.import", { entityType: "teacher", describe: describe.imported("teachers") }),
  importTeachers
);
router.delete(
  "/:teacherId",
  allowedTo("admin"),
  audited("teacher.delete", {
    entityType: "teacher",
    label: "user",
    idParam: "teacherId",
    describe: describe.deleted("teacher"),
  }),
  deleteTeacher
);

// What a teacher teaches (the teacher themself, or an admin)
router.get("/:teacherId/modules", allowedTo("teacher", "admin"), requireSelf("teacherId"), listTeacherModules);
router.get("/:teacherId/quizzes", allowedTo("teacher", "admin"), requireSelf("teacherId"), listTeacherQuizzes);
router.get("/:teacherId/dashboard", allowedTo("teacher", "admin"), requireSelf("teacherId"), getTeacherDashboard);

module.exports = router;
