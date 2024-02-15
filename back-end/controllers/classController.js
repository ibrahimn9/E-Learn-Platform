const asyncHandler = require("express-async-handler");
const classService = require("../services/classService");
const accountService = require("../services/accountService");

/**
 * @desc    Classes, filtered by name and specialty
 * @route   GET /api/v1/classes?className=&specialty=
 * @access  admin
 */
const listClasses = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await classService.listClasses(req.query) });
});

/**
 * @route   GET /api/v1/classes/:classId
 * @access  admin
 */
const getClass = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await classService.getClass(req.params.classId) });
});

/**
 * @desc    Create a class (name and specialty)
 * @route   POST /api/v1/classes
 * @access  admin
 */
const createClass = asyncHandler(async (req, res) => {
	await classService.createClass(req.body);
	res.status(201).json({ message: "Specialty added successfully" });
});

/**
 * @route   PUT /api/v1/classes/:classId
 * @access  admin
 */
const updateClass = asyncHandler(async (req, res) => {
	await classService.updateSpecialty(req.params.classId, req.body.specialty);
	res.status(200).json({ message: "Specialty updated successfully" });
});

/**
 * @route   DELETE /api/v1/classes/:classId
 * @access  admin
 */
const deleteClass = asyncHandler(async (req, res) => {
	await classService.deleteClass(req.params.classId);
	res.status(204).send();
});

/**
 * @desc    Delete every student of the class
 * @route   DELETE /api/v1/classes/:classId/students
 * @access  admin
 */
const deleteClassStudents = asyncHandler(async (req, res) => {
	await accountService.removeStudentsOfClass(req.params.classId);
	res.status(200).json({ message: "Students removed successfully" });
});

module.exports = { listClasses, getClass, createClass, updateClass, deleteClass, deleteClassStudents };
