const express = require("express");
const { audited, describe } = require("../middlewares/audit");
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
const cohortName = (body) => [body.className, body.specialty, `G${body.groupNumber}`].filter(Boolean).join(" ");
router
  .route("/")
  .get(searchCohortValidator, listCohorts)
  .post(
    createCohortValidator,
    audited("cohort.create", {
      entityType: "cohort",
      describe: ({ body }) => `Created cohort ${cohortName(body)}`,
    }),
    createCohort
  );
router
  .route("/:cohortId")
  .get(getCohort)
  .put(
    editCohortValidator,
    audited("cohort.update", {
      entityType: "cohort",
      label: "cohort",
      idParam: "cohortId",
      describe: describe.updated("cohort"),
    }),
    updateCohort
  )
  .delete(
    audited("cohort.delete", {
      entityType: "cohort",
      label: "cohort",
      idParam: "cohortId",
      describe: describe.deleted("cohort"),
    }),
    deleteCohort
  );

module.exports = router;
