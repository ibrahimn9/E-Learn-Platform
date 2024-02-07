const express = require("express");
const {
  uploadStudents,
  uploadTeachers,
  removeStudentById,
  removeStudentsByClassId,
  removeTeacherById,
  uploadStudent,
  uploadTeacher,
  getTeacherWithModules,
  updateStudent,
} = require("../controllers/adminController");
const { csvUpload } = require("../middlewares/multer");
const {
  uploadValidator,
  uploadStudentValidator,
  uploadTeacherValidator,
  updateStudentValidator,
} = require("../utils/validator/userValidator");
const router = express.Router();

const authServices = require("../controllers/authController");
// This route is Authorized For Admin
router.use(authServices.protect, authServices.allowedTo("admin"));
// /api/v1/admin/insert-new-students
router.post(
  "/insert-new-students",
  csvUpload.single("file"),
  uploadValidator,
  uploadStudents
);
// /api/v1/admin/insert-new-teachers
router.post(
  "/insert-new-teachers",
  csvUpload.single("file"),
  uploadValidator,
  uploadTeachers
);
// /api/v1/admin/delete-student/:id
router.delete("/delete-student/:id", removeStudentById);
// /api/v1/admin/delete-teacher/:id
router.delete("/delete-teacherr/:id", removeTeacherById);
// /api/v1/admin/delete-students/:id
router.delete("/delete-students/:id", removeStudentsByClassId);
// /api/v1/admin/insert-new-student
router.post("/insert-new-student", uploadStudentValidator, uploadStudent);
///api/v1/admin/insert-new-teacher
router.post("/insert-new-teacher", uploadTeacherValidator, uploadTeacher);

router.get("/teacher-modules", getTeacherWithModules);

///api/v1/admin/update-student/:id
router.put("/update-student/:id", updateStudentValidator, updateStudent);

module.exports = router;
