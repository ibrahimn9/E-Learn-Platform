const express = require("express");
const { validateIdParams } = require("../validators/common");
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
} = require("../validators/userValidator");
const { query } = require("express-validator");
const validate = require("../middlewares/validator");
const router = express.Router();

const teacherQueryValidator = [
  query("id").isInt({ min: 1 }).withMessage("id must be a positive integer"),
  validate,
];
validateIdParams(router);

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
router.delete("/delete-teacher/:id", removeTeacherById);
// /api/v1/admin/delete-students/:id
router.delete("/delete-students/:id", removeStudentsByClassId);
// /api/v1/admin/insert-new-student
router.post("/insert-new-student", uploadStudentValidator, uploadStudent);
///api/v1/admin/insert-new-teacher
router.post("/insert-new-teacher", uploadTeacherValidator, uploadTeacher);

router.get("/teacher-modules", teacherQueryValidator, getTeacherWithModules);

///api/v1/admin/update-student/:id
router.put("/update-student/:id", updateStudentValidator, updateStudent);

module.exports = router;
