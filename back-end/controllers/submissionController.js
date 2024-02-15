const asyncHandler = require("express-async-handler");
const assignmentService = require("../services/assignmentService");

/**
 * @desc    Hand in (or replace) the signed-in student's work, until the
 *          deadline and before it is evaluated
 * @route   POST /api/v1/assignments/:assignmentId/submissions (multipart: file)
 * @access  student of the module
 */
const submitWork = asyncHandler(async (req, res) => {
	const { replaced } = await assignmentService.submitWork(req.params.assignmentId, req.user.id, req.file);
	res.status(replaced ? 200 : 201).json({ message: replaced ? "Submission updated" : "Submission saved" });
});

/**
 * @route   GET /api/v1/submissions/mine
 * @access  student
 */
const listMySubmissions = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await assignmentService.submissionsOfStudent(req.user.id) });
});

/**
 * @desc    Every student's submission for an assignment
 * @route   GET /api/v1/assignments/:assignmentId/submissions
 * @access  teacher of the module
 */
const listAssignmentSubmissions = asyncHandler(async (req, res) => {
	const data = await assignmentService.submissionsOfAssignment(req.params.assignmentId);
	res.status(200).json({ data });
});

module.exports = { submitWork, listMySubmissions, listAssignmentSubmissions };
