const express = require("express");
const { validateIdParams } = require("../validators/common");
const { query } = require("express-validator");
const validate = require("../middlewares/validator");
const {
  createAssignmentValidator,
  updateAssignmentValidator,
} = require("../validators/assignmentValidator");
const router = express.Router();

const listAssignmentsValidator = [
  query(["teacherId", "moduleId"])
    .optional()
    .isInt({ min: 1 })
    .withMessage("teacherId and moduleId must be positive integers"),
  validate,
];
validateIdParams(router);
const { upload } = require("../middlewares/multer");
const {
  createAssignment,
  getAssignment,
  getAssignmentFile,
  deleteAssignment,
  updateAssignment,
  getAssignments,
  getStudentAssignments,
  getMyAssignments,
} = require("../controllers/assignmentController");
const submissionRoute = require("./submissionRoute");
const evaluationRoute = require("./evaluationRoute");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const db = require("../config/database");

const assignmentAccess = requireModuleAccess(moduleOf.assignment("assignmentId"));
const fileAccess = requireModuleAccess(async (req) => {
  const [[row]] = await db.execute(
    "SELECT a.moduleId FROM file f JOIN assignments a ON a.id = f.assignmentId WHERE f.id = ?",
    [req.params.fileId]
  );
  return row && row.moduleId;
});
// Teachers only list their own assignments
const scopeToTeacher = (req, res, next) => {
  if (req.role === "teacher") req.query.teacherId = req.user.id;
  next();
};

router.use("/:assignmentId/submission", protect, assignmentAccess, submissionRoute);
router.use(
  "/:assignmentId/evaluation",
  protect,
  allowedTo("teacher"),
  assignmentAccess,
  evaluationRoute
);
router.get("/file/:fileId", protect, fileAccess, getAssignmentFile);

router
  .route("/")
  .post(
    protect,
    allowedTo("teacher"),
    upload.single("file"),
    createAssignmentValidator,
    requireModuleAccess(moduleOf.body("moduleId")),
    createAssignment
  )
  .get(protect, allowedTo("teacher", "admin"), listAssignmentsValidator, scopeToTeacher, getAssignments);
// /api/v1/assignment/mine (declared before /:assignmentId)
router.get("/mine", protect, allowedTo("student"), getMyAssignments);
router
  .route("/module/:moduleId")
  .get(protect, requireModuleAccess(moduleOf.param("moduleId")), getStudentAssignments);
router
  .route("/:assignmentId")
  .get(protect, assignmentAccess, getAssignment)
  .delete(protect, allowedTo("teacher"), assignmentAccess, deleteAssignment)
  .put(protect, allowedTo("teacher"), assignmentAccess, updateAssignmentValidator, updateAssignment);

module.exports = router;
