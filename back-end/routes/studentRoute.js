const express = require("express");
const { audited, describe } = require("../middlewares/audit");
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
router.post(
  "/",
  allowedTo("admin"),
  uploadStudentValidator,
  audited("student.create", { entityType: "student", describe: describe.created("student") }),
  createStudent
);
router.post(
  "/import",
  allowedTo("admin"),
  csvUpload.single("file"),
  uploadValidator,
  audited("student.import", { entityType: "student", describe: describe.imported("students") }),
  importStudents
);
router
  .route("/:studentId")
  .patch(
    allowedTo("admin"),
    updateStudentValidator,
    audited("student.update", {
      entityType: "student",
      label: "user",
      idParam: "studentId",
      describe: describe.updated("student"),
    }),
    updateStudent
  )
  .delete(
    allowedTo("admin"),
    audited("student.delete", {
      entityType: "student",
      label: "user",
      idParam: "studentId",
      describe: describe.deleted("student"),
    }),
    deleteStudent
  );

// The modules of a student (the student themself, or an admin)
router.get("/:studentId/modules", requireSelf("studentId"), listStudentModules);
router.get("/:studentId/history", requireSelf("studentId"), getStudentHistory);

module.exports = router;
