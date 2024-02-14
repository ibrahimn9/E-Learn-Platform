const express = require("express");
const { validateIdParams } = require("../validators/common");
const router = express.Router();
validateIdParams(router);
const {
	createCohort,
	deleteCohort,
	getCohortAll,
	getCohortById,
	editCohort,
} = require("../controllers/cohortController");

const {
	createCohortValidator,
	editCohortValidator,
	searchCohortValidator,
} = require("../validators/cohortValidator");

const authServices = require("../controllers/authController");
// This route is Authorized For Admin
router.use(authServices.protect, authServices.allowedTo("admin"));
router.route("/").post(createCohortValidator, createCohort).get(searchCohortValidator, getCohortAll);
router.route("/:cohortId").get(getCohortById).delete(deleteCohort).put(editCohortValidator, editCohort);


module.exports = router;
