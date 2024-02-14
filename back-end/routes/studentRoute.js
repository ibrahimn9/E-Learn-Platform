const express = require("express");
const { validateIdParams } = require("../validators/common");
const router = express.Router();
validateIdParams(router);
const {
  getModulesByCohorteId,
  getModulesByStudentId,
} = require("../controllers/studentController");
const { protect } = require("../controllers/authController");
const { requireSelf } = require("../middlewares/access");
const ApiError = require("../utils/ApiError");

// Students may only read the modules of their own cohort
const requireOwnCohort = (req, res, next) => {
  if (req.role === "student" && String(req.user.idCohorte) !== String(req.params.cohortId)) {
    return next(new ApiError("You can only access your own cohort", 403));
  }
  next();
};

router.use(protect);

// /api/v1/student/modules/:studentId
router.get("/modules/:studentId", requireSelf("studentId"), getModulesByStudentId);

// /api/v1/student/:cohortId
router.get("/:cohortId", requireOwnCohort, getModulesByCohorteId);

module.exports = router;
