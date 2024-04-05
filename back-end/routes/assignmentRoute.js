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

/**
 * @openapi
 * tags:
 *   - name: Assignments
 *     description: >
 *       Work handed in as a file before a deadline, then graded by the
 *       teacher. Everything under `/assignments/{assignmentId}` needs access
 *       to the assignment's module.
 *
 * /assignments:
 *   get:
 *     tags: [Assignments]
 *     summary: List the assignments (teacher, admin; a teacher sees their own)
 *     parameters:
 *       - { name: teacherId, in: query, schema: { type: integer } }
 *       - { name: moduleId, in: query, schema: { type: integer } }
 *     responses:
 *       200: { description: The assignments }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *   post:
 *     tags: [Assignments]
 *     summary: Create an assignment (teacher of the module)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, moduleId, timeEnd]
 *             properties:
 *               name: { type: string, maxLength: 255 }
 *               description: { type: string, maxLength: 5000 }
 *               moduleId: { type: integer }
 *               timeEnd: { type: string, format: date-time, description: The deadline; it must be in the future }
 *               maxGrade: { type: number, minimum: 0, exclusiveMinimum: true, maximum: 1000, default: 20 }
 *               file: { type: string, format: binary, description: "The statement: a document, an image or an archive, up to 25 MB" }
 *     responses:
 *       201:
 *         description: Created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string }
 *                 data: { type: object, properties: { id: { type: integer } } }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /assignments/mine:
 *   get:
 *     tags: [Assignments]
 *     summary: Every assignment of the signed-in student, with its state (student)
 *     responses:
 *       200: { description: The assignments }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /assignments/files/{fileId}:
 *   get:
 *     tags: [Assignments]
 *     summary: Download a statement or a submitted file
 *     parameters:
 *       - { name: fileId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: The file
 *         content:
 *           application/octet-stream:
 *             schema: { type: string, format: binary }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *
 * /assignments/{assignmentId}:
 *   parameters:
 *     - { name: assignmentId, in: path, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Assignments]
 *     summary: One assignment
 *     responses:
 *       200: { description: The assignment }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   put:
 *     tags: [Assignments]
 *     summary: Edit an assignment (teacher of the module)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string, maxLength: 255 }
 *               description: { type: string, maxLength: 5000 }
 *               moduleId: { type: integer }
 *               timeEnd: { type: string, format: date-time }
 *               maxGrade: { type: number, minimum: 0, exclusiveMinimum: true, maximum: 1000 }
 *     responses:
 *       200: { description: Updated }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       409:
 *         description: The new maximum grade is below a grade already given
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Error" }
 *   delete:
 *     tags: [Assignments]
 *     summary: Delete an assignment (teacher of the module)
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *
 * /assignments/{assignmentId}/submissions:
 *   parameters:
 *     - { name: assignmentId, in: path, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Assignments]
 *     summary: Every student's submission (teacher of the module)
 *     responses:
 *       200: { description: The submissions }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *   post:
 *     tags: [Assignments]
 *     summary: Hand in or replace your work (student)
 *     description: Allowed until the deadline and until the teacher grades it.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file: { type: string, format: binary, description: "A document, an image or an archive, up to 25 MB" }
 *     responses:
 *       200: { description: The earlier submission was replaced }
 *       201: { description: Submitted }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403:
 *         description: Not your module or the deadline has passed
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Error" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       409:
 *         description: Already graded
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Error" }
 *
 * /assignments/{assignmentId}/evaluations:
 *   parameters:
 *     - { name: assignmentId, in: path, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Assignments]
 *     summary: The grades given (teacher of the module)
 *     responses:
 *       200: { description: The evaluations }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *   post:
 *     tags: [Assignments]
 *     summary: Grade a submission, or change its grade (teacher of the module)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [studentId]
 *             properties:
 *               studentId: { type: integer }
 *               grade: { type: number, minimum: 0, description: "At most the assignment's maximum grade" }
 *               feedback: { type: string, maxLength: 5000 }
 *               status: { type: string, maxLength: 100, deprecated: true, description: "The older free-text evaluation; a grade or a status is required" }
 *     responses:
 *       200: { description: The grade was changed }
 *       201: { description: Graded }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404:
 *         description: The student has not handed anything in
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/Error" }
 */

module.exports = router;
