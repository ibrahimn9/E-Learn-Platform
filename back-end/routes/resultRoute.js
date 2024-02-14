const express = require("express");
const { validateIdParams } = require("../validators/common");
const router = express.Router({ mergeParams: true });
validateIdParams(router);

const {
  submitResult,
  getUserResults,
  getQuizResults,
  getPassedStudents,
} = require("../controllers/resultController");
const { protect, allowedTo } = require("../controllers/authController");
const { resolveQuizId } = require("../middlewares/quizId");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { submitResultValidator } = require("../validators/resultValidator");

const quizAccess = requireModuleAccess(moduleOf.quiz("quizId"));

// /api/v1/quiz/:quizId/result
router
  .route("/")
  .post(protect, allowedTo("student"), resolveQuizId, quizAccess, submitResultValidator, submitResult)
  .get(protect, allowedTo("teacher"), resolveQuizId, quizAccess, getQuizResults);

// /api/v1/result/module/:moduleId (results of the current student)
router.get(
  "/module/:moduleId",
  protect,
  allowedTo("student"),
  requireModuleAccess(moduleOf.param("moduleId")),
  getUserResults
);

// /api/v1/result/quiz/:quizId/students
router.get(
  "/quiz/:quizId/students",
  protect,
  allowedTo("teacher", "admin"),
  quizAccess,
  getPassedStudents
);

module.exports = router;
