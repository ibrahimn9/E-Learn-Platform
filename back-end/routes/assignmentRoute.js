const express = require("express");
const { query } = require("express-validator");
const { validateIdParams } = require("../validators/common");
const validate = require("../middlewares/validator");
const db = require("../config/database");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { upload } = require("../middlewares/multer");
const {
  createAssignment,
  getAssignment,
  getAssignmentFile,
  deleteAssignment,
  updateAssignment,
  getAssignments,
  getMyAssignments,
} = require("../controllers/assignmentController");
const {
  submitAssignment,
  showAssignmentSubmission,
} = require("../controllers/submissionController");
const {
  evaluateSubmission,
  getAssignmentEvaluation,
} = require("../controllers/evaluationController");
const {
  createAssignmentValidator,
  updateAssignmentValidator,
} = require("../validators/assignmentValidator");
const { evaluateValidator } = require("../validators/evaluationValidator");

const listAssignmentsValidator = [
  query(["teacherId", "moduleId"])
    .optional()
    .isInt({ min: 1 })
    .withMessage("teacherId and moduleId must be positive integers"),
  validate,
];

// Teachers only list their own assignments
const scopeToTeacher = (req, res, next) => {
  if (req.role === "teacher") req.query.teacherId = req.user.id;
  next();
};

const assignmentAccess = requireModuleAccess(moduleOf.assignment("assignmentId"));
const fileAccess = requireModuleAccess(async (req) => {
  const [[row]] = await db.execute(
    "SELECT a.module_id FROM files f JOIN assignments a ON a.id = f.assignment_id WHERE f.id = ?",
    [req.params.fileId]
  );
  return row && row.moduleId;
});

// /api/v1/assignments (a module's assignments: GET /modules/:moduleId/assignments)
const router = validateIdParams(express.Router());
router.use(protect);

router
  .route("/")
  .get(allowedTo("teacher", "admin"), listAssignmentsValidator, scopeToTeacher, getAssignments)
  .post(
    allowedTo("teacher"),
    upload.single("file"),
    createAssignmentValidator,
    requireModuleAccess(moduleOf.body("moduleId")),
    createAssignment
  );
// every assignment of the signed-in student, across modules
router.get("/mine", allowedTo("student"), getMyAssignments);
router.get("/files/:fileId", fileAccess, getAssignmentFile);

router
  .route("/:assignmentId")
  .get(assignmentAccess, getAssignment)
  .put(allowedTo("teacher"), assignmentAccess, updateAssignmentValidator, updateAssignment)
  .delete(allowedTo("teacher"), assignmentAccess, deleteAssignment);

// Students hand in their work, teachers read it
router
  .route("/:assignmentId/submissions")
  .get(allowedTo("teacher"), assignmentAccess, showAssignmentSubmission)
  .post(allowedTo("student"), assignmentAccess, upload.single("file"), submitAssignment);

router
  .route("/:assignmentId/evaluations")
  .get(allowedTo("teacher"), assignmentAccess, getAssignmentEvaluation)
  .post(allowedTo("teacher"), assignmentAccess, evaluateValidator, evaluateSubmission);

module.exports = router;
