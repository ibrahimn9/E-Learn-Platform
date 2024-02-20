const asyncHandler = require("express-async-handler");
const assignmentService = require("../services/assignmentService");

/**
 * @desc    Grade a student's submission (or change the grade):
 *          { studentId, grade?, feedback?, status? }, a grade or a status at least
 * @route   POST /api/v1/assignments/:assignmentId/evaluations
 * @access  teacher of the module
 */
const evaluateSubmission = asyncHandler(async (req, res) => {
	const { created } = await assignmentService.evaluate(req.params.assignmentId, req.body, req.user.id);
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
