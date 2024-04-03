const express = require("express");
const { audited, describe } = require("../middlewares/audit");
const { query } = require("express-validator");
const validate = require("../middlewares/validator");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const {
  listModules,
  getModule,
  createModule,
  updateModule,
  deleteModule,
} = require("../controllers/moduleController");
const { createChapter, listChapters } = require("../controllers/chapterController");
const { listModuleMoocs } = require("../controllers/moocController");
const { listModuleResources } = require("../controllers/resourceController");
const { listModuleQuizzes } = require("../controllers/quizController");
const { listModuleAssignments } = require("../controllers/assignmentController");
const { listMyModuleResults } = require("../controllers/resultController");
const { getModuleProgress } = require("../controllers/progressController");
const { getGradebook } = require("../controllers/gradebookController");
const { listQuestionBank } = require("../controllers/questionController");
const { questionBankValidator } = require("../validators/questionValidator");
const {
  createModuleValidator,
  updateModuleValidator,
  searchModuleValidator,
} = require("../validators/moduleValidator");
const { chapterValidator } = require("../validators/chapterValidator");

// /api/v1/modules
const router = validateIdParams(express.Router());
router.use(protect);

router
  .route("/")
  .get(allowedTo("admin", "teacher"), searchModuleValidator, listModules)
  .post(
    allowedTo("admin"),
    createModuleValidator,
    audited("module.create", { entityType: "module", describe: ({ body }) => `Created module ${body.name}` }),
    createModule
  );

// Everything below /:moduleId needs access to that module
const moduleAccess = requireModuleAccess(moduleOf.param("moduleId"));

router
  .route("/:moduleId")
  .get(moduleAccess, getModule)
  .put(
    allowedTo("admin"),
    updateModuleValidator,
    audited("module.update", {
      entityType: "module",
      label: "module",
      idParam: "moduleId",
      describe: describe.updated("module"),
    }),
    updateModule
  )
  .delete(
    allowedTo("admin"),
    audited("module.delete", {
      entityType: "module",
      label: "module",
      idParam: "moduleId",
      describe: describe.deleted("module"),
    }),
    deleteModule
  );

router
  .route("/:moduleId/chapters")
  .get(moduleAccess, listChapters)
  .post(allowedTo("teacher"), moduleAccess, chapterValidator, createChapter);

router.get("/:moduleId/moocs", moduleAccess, listModuleMoocs);
router.get("/:moduleId/resources", moduleAccess, listModuleResources);
router.get("/:moduleId/quizzes", moduleAccess, listModuleQuizzes);
router.get("/:moduleId/assignments", moduleAccess, listModuleAssignments);

// Every student's marks, for the module's teachers (?format=csv to download)
router.get(
  "/:moduleId/gradebook",
  allowedTo("teacher", "admin"),
  moduleAccess,
  query("format").optional().isIn(["json", "csv"]).withMessage("format must be json or csv"),
  validate,
  getGradebook
);

// The question bank: the questions of all the module's quizzes, to reuse
router.get("/:moduleId/questions", allowedTo("teacher"), moduleAccess, questionBankValidator, listQuestionBank);

// The signed-in student's own quiz results and reading progress
router.get("/:moduleId/results", allowedTo("student"), moduleAccess, listMyModuleResults);
router.get("/:moduleId/progress", allowedTo("student"), moduleAccess, getModuleProgress);


/**
 * @openapi
 * tags:
 *   - name: Modules
 *     description: >
 *       Modules and what they hold. Everything under `/modules/{moduleId}`
 *       needs access to the module: admins have it to every module, a
 *       teacher to the modules they edit or teach, a student to the modules
 *       of their cohort.
 * components:
 *   schemas:
 *     ModuleInput:
 *       type: object
 *       properties:
 *         name: { type: string, maxLength: 255 }
 *         description: { type: string, maxLength: 5000 }
 *         semester: { type: string, enum: [S1, S2] }
 *         teachers: { type: array, items: { type: integer }, description: Ids of its teachers }
 *         editor: { type: integer, description: Id of the teacher who edits its content }
 *
 * /modules:
 *   get:
 *     tags: [Modules]
 *     summary: Search the modules (admin, teacher)
 *     description: A teacher only gets the modules they edit or teach.
 *     parameters:
 *       - { name: name, in: query, schema: { type: string } }
 *       - { name: semester, in: query, schema: { type: string } }
 *       - { name: editor, in: query, schema: { type: string } }
 *       - { name: className, in: query, schema: { type: string } }
 *       - { name: specialty, in: query, schema: { type: string } }
 *       - { name: sort, in: query, schema: { type: string, enum: [name, semester, createdAt], default: name } }
 *       - { $ref: "#/components/parameters/Order" }
 *       - { $ref: "#/components/parameters/Page" }
 *       - { $ref: "#/components/parameters/Limit" }
 *     responses:
 *       200:
 *         description: The modules
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data: { type: array, items: { type: object } }
 *                 meta: { $ref: "#/components/schemas/ListMeta" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *   post:
 *     tags: [Modules]
 *     summary: Create a module (admin)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             allOf:
 *               - $ref: "#/components/schemas/ModuleInput"
 *               - type: object
 *                 required: [name, semester, classes, teachers, editor]
 *                 properties:
 *                   classes: { type: array, items: { type: integer }, description: Ids of the classes that take it }
 *     responses:
 *       201: { description: Created }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /modules/{moduleId}:
 *   parameters:
 *     - { name: moduleId, in: path, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Modules]
 *     summary: One module
 *     responses:
 *       200: { description: The module }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   put:
 *     tags: [Modules]
 *     summary: Edit a module (admin)
 *     description: Its classes cannot change.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: "#/components/schemas/ModuleInput" }
 *     responses:
 *       200: { description: Updated }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   delete:
 *     tags: [Modules]
 *     summary: Delete a module and everything in it (admin)
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *
 * /modules/{moduleId}/chapters:
 *   parameters:
 *     - { name: moduleId, in: path, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Modules]
 *     summary: The chapters of a module, with their documents
 *     responses:
 *       200: { description: The chapters }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *   post:
 *     tags: [Modules]
 *     summary: Add a chapter (teacher of the module)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title: { type: string, maxLength: 255 }
 *               description: { type: string, maxLength: 5000 }
 *     responses:
 *       201: { description: Created }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /modules/{moduleId}/moocs:
 *   get:
 *     tags: [Modules]
 *     summary: The videos of a module
 *     parameters:
 *       - { name: moduleId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: The list }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /modules/{moduleId}/resources:
 *   get:
 *     tags: [Modules]
 *     summary: The external resources of a module
 *     parameters:
 *       - { name: moduleId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: The list }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /modules/{moduleId}/quizzes:
 *   get:
 *     tags: [Modules]
 *     summary: The quizzes of a module
 *     parameters:
 *       - { name: moduleId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: The list }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /modules/{moduleId}/assignments:
 *   get:
 *     tags: [Modules]
 *     summary: The assignments of a module
 *     parameters:
 *       - { name: moduleId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: The list }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /modules/{moduleId}/gradebook:
 *   get:
 *     tags: [Modules]
 *     summary: Every student's marks in a module (teacher, admin)
 *     description: >
 *       A row per student with each quiz score, each assignment grade and the
 *       average out of 20. `format=csv` downloads it as a spreadsheet.
 *     parameters:
 *       - { name: moduleId, in: path, required: true, schema: { type: integer } }
 *       - { name: format, in: query, schema: { type: string, enum: [json, csv], default: json } }
 *     responses:
 *       200:
 *         description: The gradebook
 *         content:
 *           application/json: { schema: { type: object } }
 *           text/csv: { schema: { type: string } }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /modules/{moduleId}/questions:
 *   get:
 *     tags: [Modules]
 *     summary: The question bank of a module (teacher)
 *     description: The questions of all its quizzes, to copy into another one.
 *     parameters:
 *       - { name: moduleId, in: path, required: true, schema: { type: integer } }
 *       - { name: search, in: query, schema: { type: string, maxLength: 100 } }
 *     responses:
 *       200: { description: The questions }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /modules/{moduleId}/results:
 *   get:
 *     tags: [Modules]
 *     summary: The signed-in student's quiz results in a module
 *     parameters:
 *       - { name: moduleId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: The list }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /modules/{moduleId}/progress:
 *   get:
 *     tags: [Modules]
 *     summary: The signed-in student's progress in a module
 *     description: Which documents they finished and how far they watched each video.
 *     parameters:
 *       - { name: moduleId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: The progress }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 */

module.exports = router;
