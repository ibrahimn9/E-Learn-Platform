const asyncHandler = require("express-async-handler");
const assignmentService = require("../services/assignmentService");

/**
 * @desc    Evaluate a student's submission (or change the evaluation)
 * @route   POST /api/v1/assignments/:assignmentId/evaluations
 * @access  teacher of the module
 */
const evaluateSubmission = asyncHandler(async (req, res) => {
	const { created } = await assignmentService.evaluate(req.params.assignmentId, req.body);
	res
		.status(created ? 201 : 200)
		.json({ message: created ? "Evaluation added successfully" : "Evaluation updated successfully" });
});

/**
 * @route   GET /api/v1/assignments/:assignmentId/evaluations
 * @access  teacher of the module
 */
const listEvaluations = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await assignmentService.evaluationsOfAssignment(req.params.assignmentId) });
});

module.exports = { evaluateSubmission, listEvaluations };
