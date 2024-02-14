const express = require("express");
const { validateIdParams } = require("../validators/common");
const ApiError = require("../utils/ApiError");
const { protect, allowedTo } = require("../controllers/authController");
const {
  createCohort,
  deleteCohort,
  getCohortAll,
  getCohortById,
  editCohort,
} = require("../controllers/cohortController");
const { getModulesByCohorteId } = require("../controllers/studentController");
const {
  createCohortValidator,
  editCohortValidator,
  searchCohortValidator,
} = require("../validators/cohortValidator");

// Students may only read the modules of their own cohort
const requireOwnCohort = (req, res, next) => {
  if (req.role === "student" && String(req.user.idCohorte) !== String(req.params.cohortId)) {
    return next(new ApiError("You can only access your own cohort", 403));
  }
  next();
};

// /api/v1/cohorts
const router = validateIdParams(express.Router());
router.use(protect);

router.get("/:cohortId/modules", allowedTo("admin", "student"), requireOwnCohort, getModulesByCohorteId);

// Managing cohorts is reserved to admins
router.use(allowedTo("admin"));
router.route("/").get(searchCohortValidator, getCohortAll).post(createCohortValidator, createCohort);
router
  .route("/:cohortId")
  .get(getCohortById)
  .put(editCohortValidator, editCohort)
  .delete(deleteCohort);

module.exports = router;
