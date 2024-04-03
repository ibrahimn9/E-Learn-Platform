const express = require("express");
const { audited, describe } = require("../middlewares/audit");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { requireSelf } = require("../middlewares/access");
const { csvUpload } = require("../middlewares/multer");
const {
  createTeacher,
  importTeachers,
  deleteTeacher,
  listTeacherModules,
} = require("../controllers/teacherController");
const { listTeacherQuizzes } = require("../controllers/quizController");
const { getTeacherDashboard } = require("../controllers/statsController");
const { uploadValidator, uploadTeacherValidator } = require("../validators/userValidator");

// /api/v1/teachers
const router = validateIdParams(express.Router());
router.use(protect);

// Admins manage teacher accounts
router.post(
  "/",
  allowedTo("admin"),
  uploadTeacherValidator,
  audited("teacher.create", { entityType: "teacher", describe: describe.created("teacher") }),
  createTeacher
);
router.post(
  "/import",
  allowedTo("admin"),
  csvUpload.single("file"),
  uploadValidator,
  audited("teacher.import", { entityType: "teacher", describe: describe.imported("teachers") }),
  importTeachers
);
router.delete(
  "/:teacherId",
  allowedTo("admin"),
  audited("teacher.delete", {
    entityType: "teacher",
    label: "user",
    idParam: "teacherId",
    describe: describe.deleted("teacher"),
  }),
  deleteTeacher
);

// What a teacher teaches (the teacher themself, or an admin)
router.get("/:teacherId/modules", allowedTo("teacher", "admin"), requireSelf("teacherId"), listTeacherModules);
router.get("/:teacherId/quizzes", allowedTo("teacher", "admin"), requireSelf("teacherId"), listTeacherQuizzes);
router.get("/:teacherId/dashboard", allowedTo("teacher", "admin"), requireSelf("teacherId"), getTeacherDashboard);

/**
 * @openapi
 * tags:
 *   - name: Teachers
 *     description: Teacher accounts (admin) and what a teacher teaches
 *
 * /teachers:
 *   post:
 *     tags: [Teachers]
 *     summary: Create a teacher (admin)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: "#/components/schemas/NewAccount" }
 *     responses:
 *       201: { description: "Created, and invited by email when no password was given" }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /teachers/import:
 *   post:
 *     tags: [Teachers]
 *     summary: Import teachers from a CSV file (admin)
 *     description: >
 *       Columns `fullName` and `email`, and an optional `password`. Nothing is
 *       created when a row is invalid: the 400 lists the rows and their errors.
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
 * /teachers/{teacherId}:
 *   delete:
 *     tags: [Teachers]
 *     summary: Delete a teacher (admin)
 *     parameters:
 *       - { name: teacherId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *
 * /teachers/{teacherId}/modules:
 *   get:
 *     tags: [Teachers]
 *     summary: The modules a teacher edits or teaches, with their chapters and documents
 *     description: For the teacher themself or an admin.
 *     parameters:
 *       - { name: teacherId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: The modules }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /teachers/{teacherId}/quizzes:
 *   get:
 *     tags: [Teachers]
 *     summary: The quizzes of a teacher's modules
 *     description: For the teacher themself or an admin.
 *     parameters:
 *       - { name: teacherId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: The quizzes }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /teachers/{teacherId}/dashboard:
 *   get:
 *     tags: [Teachers]
 *     summary: A teacher's dashboard figures
 *     description: >
 *       Per module the students, quizzes and assignments, the share of work
 *       handed in and the quiz average; the work waiting for a grade; the
 *       deadlines of the next two weeks.
 *     parameters:
 *       - { name: teacherId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: The figures
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     modules: { type: array, items: { type: object } }
 *                     toGrade: { type: array, items: { type: object } }
 *                     upcoming: { type: array, items: { type: object } }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 */

module.exports = router;
