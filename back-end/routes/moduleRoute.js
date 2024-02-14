const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const {
  createModule,
  deleteModule,
  getModuleAll,
  getModuleById,
  updateModule,
} = require("../controllers/moduleController");
const { createChapter, getAllChapters } = require("../controllers/chapterController");
const { getMoocByModule } = require("../controllers/moocController");
const { getAllResourcesByModuleId } = require("../controllers/resourceController");
const { fetchQuizByModule } = require("../controllers/quizController");
const { getStudentAssignments } = require("../controllers/assignmentController");
const { getUserResults } = require("../controllers/resultController");
const { getModuleProgress } = require("../controllers/progressController");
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
  .get(allowedTo("admin", "teacher"), searchModuleValidator, getModuleAll)
  .post(allowedTo("admin"), createModuleValidator, createModule);

// Everything below /:moduleId needs access to that module
const moduleAccess = requireModuleAccess(moduleOf.param("moduleId"));

router
  .route("/:moduleId")
  .get(moduleAccess, getModuleById)
  .put(allowedTo("admin"), updateModuleValidator, updateModule)
  .delete(allowedTo("admin"), deleteModule);

router
  .route("/:moduleId/chapters")
  .get(moduleAccess, getAllChapters)
  .post(allowedTo("teacher"), moduleAccess, chapterValidator, createChapter);

router.get("/:moduleId/moocs", moduleAccess, getMoocByModule);
router.get("/:moduleId/resources", moduleAccess, getAllResourcesByModuleId);
router.get("/:moduleId/quizzes", moduleAccess, fetchQuizByModule);
router.get("/:moduleId/assignments", moduleAccess, getStudentAssignments);

// The signed-in student's own quiz results and reading progress
router.get("/:moduleId/results", allowedTo("student"), moduleAccess, getUserResults);
router.get("/:moduleId/progress", allowedTo("student"), moduleAccess, getModuleProgress);

module.exports = router;
