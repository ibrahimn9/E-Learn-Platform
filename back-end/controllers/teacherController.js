const asyncHandler = require("express-async-handler");
const accountService = require("../services/accountService");
const moduleService = require("../services/moduleService");
const createdMessage = require("./createdMessage");

/**
 * @desc    Create a teacher. Without a password they get an invitation email.
 * @route   POST /api/v1/teachers
 * @access  admin
 */
const createTeacher = asyncHandler(async (req, res) => {
	const { invited } = await accountService.createTeacher(req.body, req.user.id);
	res.status(201).json(createdMessage("Teacher", invited));
});

/**
 * @desc    Import teachers from a CSV file (fullName, email, password?)
 * @route   POST /api/v1/teachers/import
 * @access  admin
 */
const importTeachers = asyncHandler(async (req, res) => {
	const report = await accountService.importTeachers(req.file.path, req.user.id);
	res.status(201).json({ message: report.message, data: report.summary });
});

/**
 * @desc    Delete a teacher
 * @route   DELETE /api/v1/teachers/:teacherId
 * @access  admin
 */
const deleteTeacher = asyncHandler(async (req, res) => {
	await accountService.removeTeacher(req.params.teacherId);
	res.status(200).json({ message: "Teacher removed successfully" });
});

/**
 * @desc    The modules a teacher edits or teaches, with chapters and documents
 * @route   GET /api/v1/teachers/:teacherId/modules
 * @access  the teacher, admin
 */
const listTeacherModules = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await moduleService.modulesOfTeacher(req.params.teacherId) });
});

module.exports = { createTeacher, importTeachers, deleteTeacher, listTeacherModules };
