const asyncHandler = require("express-async-handler");
const accountService = require("../services/accountService");
const moduleService = require("../services/moduleService");
const courseService = require("../services/courseService");
const { historyOf } = require("../services/historyService");
const createdMessage = require("./createdMessage");


/**
 * @desc    Create a student. Without a password they get an invitation email.
 * @route   POST /api/v1/students
 * @access  admin
 */
const createStudent = asyncHandler(async (req, res) => {
	const { invited } = await accountService.createStudent(req.body, req.user.id);
	res.status(201).json(createdMessage("Student", invited));
});

/**
 * @desc    Import students from a CSV file (fullName, email, classId, groupNumber, password?)
 * @route   POST /api/v1/students/import
 * @access  admin
 */
const importStudents = asyncHandler(async (req, res) => {
	const report = await accountService.importStudents(req.file.path, req.user.id);
	res.status(201).json({ message: report.message, data: report.summary });
});

/**
 * @desc    Update a student's name, email or cohort
 * @route   PATCH /api/v1/students/:studentId
 * @access  admin
 */
const updateStudent = asyncHandler(async (req, res) => {
	await accountService.updateStudent(req.params.studentId, req.body);
	res.status(200).json({ message: "Student updated successfully" });
});

/**
 * @desc    Delete a student
 * @route   DELETE /api/v1/students/:studentId
 * @access  admin
 */
const deleteStudent = asyncHandler(async (req, res) => {
	await accountService.removeStudent(req.params.studentId);
	res.status(200).json({ message: "Student removed successfully" });
});

/**
 * @desc    The modules of a student's cohort, each with the student's progress
 * @route   GET /api/v1/students/:studentId/modules
 * @access  the student, admin
 */
const listStudentModules = asyncHandler(async (req, res) => {
	const modules = await moduleService.modulesOfStudent(req.params.studentId);
	res.status(200).json({ data: await courseService.withProgress(Number(req.params.studentId), modules) });
});

/**
 * @desc    The quizzes a student took and the work they handed in, newest
 *          first, with scores, grades and feedback
 * @route   GET /api/v1/students/:studentId/history
 * @access  the student, admin
 */
const getStudentHistory = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await historyOf(Number(req.params.studentId)) });
});

module.exports = {
	getStudentHistory,
	createStudent,
	importStudents,
	updateStudent,
	deleteStudent,
	listStudentModules,
};
