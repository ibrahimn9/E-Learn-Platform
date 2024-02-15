const express = require("express");
const { validateIdParams } = require("../validators/common");
const ApiError = require("../utils/ApiError");
const { protect, allowedTo } = require("../middlewares/auth");
const {
  listCohorts,
  getCohort,
  createCohort,
  updateCohort,
  deleteCohort,
  listCohortModules,
} = require("../controllers/cohortController");
const {
  createCohortValidator,
  editCohortValidator,
  searchCohortValidator,
} = require("../validators/cohortValidator");

// Students may only read the modules of their own cohort
const requireOwnCohort = (req, res, next) => {
  if (req.role === "student" && String(req.user.cohortId) !== String(req.params.cohortId)) {
    return next(new ApiError("You can only access your own cohort", 403));
  }
  next();
};

// /api/v1/cohorts
const router = validateIdParams(express.Router());
router.use(protect);

router.get("/:cohortId/modules", allowedTo("admin", "student"), requireOwnCohort, listCohortModules);

// Managing cohorts is reserved to admins
router.use(allowedTo("admin"));
router.route("/").get(searchCohortValidator, listCohorts).post(createCohortValidator, createCohort);
router
  .route("/:cohortId")
  .get(getCohort)
  .put(editCohortValidator, updateCohort)
  .delete(deleteCohort);

module.exports = router;
