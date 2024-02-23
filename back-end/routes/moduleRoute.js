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

module.exports = router;
