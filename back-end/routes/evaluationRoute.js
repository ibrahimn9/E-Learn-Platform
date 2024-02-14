const express = require("express");
const { validateIdParams } = require("../validators/common");
const { evaluateValidator } = require("../validators/evaluationValidator");
const router = express.Router({ mergeParams: true });
validateIdParams(router);

const {
    evaluateSubmission,
    getAssignmentEvaluation,
} = require("../controllers/evaluationController");

const authServices = require("../controllers/authController");
// Teachers evaluate the submissions of an assignment (mounted under /assignment/:assignmentId/evaluation)

router
    .route("/")
    .post(
        authServices.protect,
        authServices.allowedTo("teacher"),
        evaluateValidator,
        evaluateSubmission
    )
    .get(
        authServices.protect,
        authServices.allowedTo("teacher"),
        getAssignmentEvaluation
    );

module.exports = router;
