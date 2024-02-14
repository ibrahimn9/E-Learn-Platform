const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../controllers/authController");
const { requireSelf } = require("../middlewares/access");
const { csvUpload } = require("../middlewares/multer");
const {
  uploadStudents,
  uploadStudent,
  updateStudent,
  removeStudentById,
} = require("../controllers/adminController");
const { getModulesByStudentId } = require("../controllers/studentController");
const {
  uploadValidator,
  uploadStudentValidator,
  updateStudentValidator,
} = require("../validators/userValidator");

// /api/v1/students
const router = validateIdParams(express.Router());
router.use(protect);

// Admins manage student accounts
router.post("/", allowedTo("admin"), uploadStudentValidator, uploadStudent);
router.post("/import", allowedTo("admin"), csvUpload.single("file"), uploadValidator, uploadStudents);
router
  .route("/:studentId")
  .patch(allowedTo("admin"), updateStudentValidator, updateStudent)
  .delete(allowedTo("admin"), removeStudentById);

// The modules of a student (the student themself, or an admin)
router.get("/:studentId/modules", requireSelf("studentId"), getModulesByStudentId);

module.exports = router;
