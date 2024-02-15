const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const assignmentService = require("../services/assignmentService");

/**
 * @desc    Assignments, by teacher and module (a teacher: their own)
 * @route   GET /api/v1/assignments?teacherId=&moduleId=
 * @access  admin, teacher
 */
const listAssignments = asyncHandler(async (req, res) => {
	const data = await assignmentService.listAssignments(req.query, req.user, req.role);
	res.status(200).json({ data });
});

/**
 * @desc    Create an assignment (multipart: name, moduleId, timeEnd, description?, file?)
 * @route   POST /api/v1/assignments
 * @access  teacher of the module
 */
const createAssignment = asyncHandler(async (req, res) => {
	const id = await assignmentService.createAssignment(req.body, req.file, req.user.id);
	res.status(201).json({ message: "Assignment created successfully", data: { id } });
});

/**
 * @route   GET /api/v1/assignments/:assignmentId
 * @access  users with access to the module
 */
const getAssignment = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await assignmentService.getAssignment(req.params.assignmentId) });
});

/**
 * @route   PUT /api/v1/assignments/:assignmentId
 * @access  teacher of the module (and of the target module when moving it)
 */
const updateAssignment = asyncHandler(async (req, res) => {
	await assignmentService.updateAssignment(req.params.assignmentId, req.body, req.user, req.role);
	res.status(200).json({ message: "Assignment updated successfully" });
});

/**
 * @route   DELETE /api/v1/assignments/:assignmentId
 * @access  teacher of the module
 */
const deleteAssignment = asyncHandler(async (req, res) => {
	await assignmentService.deleteAssignment(req.params.assignmentId);
	res.status(204).send();
});

/**
 * @route   GET /api/v1/modules/:moduleId/assignments
 * @access  users with access to the module
 */
const listModuleAssignments = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await assignmentService.assignmentsOfModule(req.params.moduleId) });
});

/**
 * @desc    Every assignment of the signed-in student, with its state
 * @route   GET /api/v1/assignments/mine
 * @access  student
 */
const listMyAssignments = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await assignmentService.assignmentsOfStudent(req.user.id) });
});

/**
 * @desc    Download the file attached to an assignment
 * @route   GET /api/v1/assignments/files/:fileId
 * @access  users with access to the module
 */
const downloadAssignmentFile = asyncHandler(async (req, res, next) => {
	const filePath = await assignmentService.attachedFilePath(req.params.fileId);
	// a file missing on disk becomes a 404 instead of a hanging request
	res.sendFile(filePath, (err) => {
		if (err && !res.headersSent) next(new ApiError("File not found", 404));
	});
});

module.exports = {
	listAssignments,
	createAssignment,
	getAssignment,
	updateAssignment,
	deleteAssignment,
	listModuleAssignments,
	listMyAssignments,
	downloadAssignmentFile,
};
