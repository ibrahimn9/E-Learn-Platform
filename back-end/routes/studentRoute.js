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

/**
 * @openapi
 * tags:
 *   - name: Students
 *     description: Student accounts (admin) and a student's own modules and history
 * components:
 *   schemas:
 *     NewAccount:
 *       type: object
 *       required: [fullName, email]
 *       properties:
 *         fullName: { type: string, maxLength: 255 }
 *         email: { type: string, format: email, maxLength: 255 }
 *         password:
 *           type: string
 *           format: password
 *           description: "Leave it out to email an invitation: the person then chooses their own"
 *     ImportReport:
 *       type: object
 *       properties:
 *         message: { type: string, example: "12 students imported, 12 invited by email" }
 *         data:
 *           type: object
 *           properties:
 *             imported: { type: integer }
 *             invited: { type: integer }
 *             failedInvites: { type: integer }
 *             rows: { type: array, items: { type: object } }
 *
 * /students:
 *   post:
 *     tags: [Students]
 *     summary: Create a student (admin)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             allOf:
 *               - $ref: "#/components/schemas/NewAccount"
 *               - type: object
 *                 required: [classId, groupNumber]
 *                 properties:
 *                   classId: { type: integer }
 *                   groupNumber: { type: integer, minimum: 1, maximum: 99, description: Their cohort in that class }
 *     responses:
 *       201: { description: "Created, and invited by email when no password was given" }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /students/import:
 *   post:
 *     tags: [Students]
 *     summary: Import students from a CSV file (admin)
 *     description: >
 *       Columns `fullName`, `email`, `class` (`2CS/ISI`, or the class id)
 *       and `groupNumber`, and an optional `password`. Nothing is created
 *       when a row is invalid: the 400 lists the rows and their errors.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file: { type: string, format: binary, description: "CSV, up to 2 MB" }
 *     responses:
 *       201:
 *         description: Every row was imported
 *         content: { application/json: { schema: { $ref: "#/components/schemas/ImportReport" } } }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /students/{studentId}:
 *   parameters:
 *     - { name: studentId, in: path, required: true, schema: { type: integer } }
 *   patch:
 *     tags: [Students]
 *     summary: Edit a student (admin)
 *     description: A new `groupNumber` or `classId` moves the student to that cohort.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fullName: { type: string, maxLength: 255 }
 *               email: { type: string, format: email }
 *               groupNumber: { type: integer, minimum: 1, maximum: 99 }
 *               classId: { type: integer }
 *     responses:
 *       200: { description: Updated }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   delete:
 *     tags: [Students]
 *     summary: Delete a student (admin)
 *     responses:
 *       200: { description: Deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *
 * /students/{studentId}/modules:
 *   get:
 *     tags: [Students]
 *     summary: The modules of a student, with their progress
 *     description: For the student themself or an admin.
 *     parameters:
 *       - { name: studentId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: "Each module with `progress`: finished, total and percent" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /students/{studentId}/history:
 *   get:
 *     tags: [Students]
 *     summary: The quizzes taken and the work handed in, newest first
 *     description: For the student themself or an admin.
 *     parameters:
 *       - { name: studentId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: "Items of `type` quiz (score, total) or assignment (grade, feedback), with their date" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 */

module.exports = router;
