const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { requireSelf } = require("../middlewares/access");
const { csvUpload } = require("../middlewares/multer");
const {
  createStudent,
  importStudents,
  updateStudent,
  deleteStudent,
  listStudentModules,
  getStudentHistory,
} = require("../controllers/studentController");
const {
  uploadValidator,
  uploadStudentValidator,
  updateStudentValidator,
} = require("../validators/userValidator");

// /api/v1/students
const router = validateIdParams(express.Router());
router.use(protect);

// Admins manage student accounts
router.post("/", allowedTo("admin"), uploadStudentValidator, createStudent);
router.post("/import", allowedTo("admin"), csvUpload.single("file"), uploadValidator, importStudents);
router
  .route("/:studentId")
  .patch(allowedTo("admin"), updateStudentValidator, updateStudent)
  .delete(allowedTo("admin"), deleteStudent);

// The modules of a student (the student themself, or an admin)
router.get("/:studentId/modules", requireSelf("studentId"), listStudentModules);
router.get("/:studentId/history", requireSelf("studentId"), getStudentHistory);

module.exports = router;
