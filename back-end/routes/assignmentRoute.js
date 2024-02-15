const express = require("express");
const { query } = require("express-validator");
const { validateIdParams } = require("../validators/common");
const validate = require("../middlewares/validator");
const { protect, allowedTo } = require("../middlewares/auth");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { upload } = require("../middlewares/multer");
const {
  listAssignments,
  createAssignment,
  getAssignment,
  updateAssignment,
  deleteAssignment,
  listMyAssignments,
  downloadAssignmentFile,
} = require("../controllers/assignmentController");
const { submitWork, listAssignmentSubmissions } = require("../controllers/submissionController");
const { evaluateSubmission, listEvaluations } = require("../controllers/evaluationController");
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

const assignmentAccess = requireModuleAccess(moduleOf.assignment("assignmentId"));
const fileAccess = requireModuleAccess(moduleOf.file("fileId"));

// /api/v1/assignments (a module's assignments: GET /modules/:moduleId/assignments)
const router = validateIdParams(express.Router());
router.use(protect);

router
  .route("/")
  .get(allowedTo("teacher", "admin"), listAssignmentsValidator, listAssignments)
  .post(
    allowedTo("teacher"),
    upload.single("file"),
    createAssignmentValidator,
    requireModuleAccess(moduleOf.body("moduleId")),
    createAssignment
  );
// every assignment of the signed-in student, across modules
router.get("/mine", allowedTo("student"), listMyAssignments);
router.get("/files/:fileId", fileAccess, downloadAssignmentFile);

router
  .route("/:assignmentId")
  .get(assignmentAccess, getAssignment)
  .put(allowedTo("teacher"), assignmentAccess, updateAssignmentValidator, updateAssignment)
  .delete(allowedTo("teacher"), assignmentAccess, deleteAssignment);

// Students hand in their work, teachers read it
router
  .route("/:assignmentId/submissions")
  .get(allowedTo("teacher"), assignmentAccess, listAssignmentSubmissions)
  .post(allowedTo("student"), assignmentAccess, upload.single("file"), submitWork);

router
  .route("/:assignmentId/evaluations")
  .get(allowedTo("teacher"), assignmentAccess, listEvaluations)
  .post(allowedTo("teacher"), assignmentAccess, evaluateValidator, evaluateSubmission);

module.exports = router;
