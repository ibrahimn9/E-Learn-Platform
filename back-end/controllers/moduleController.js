const asyncHandler = require("express-async-handler");
const moduleService = require("../services/moduleService");
const Module = require("../models/module.model");
const { listOptions } = require("../utils/listQuery");

/**
 * @desc    Modules, filtered by class, name, editor and semester (paginated)
 * @route   GET /api/v1/modules?className=&specialty=&name=&editor=&semester=
 * @access  admin, teacher (their own modules)
 */
const listModules = asyncHandler(async (req, res) => {
	const { rows, meta } = await moduleService.listModules(
		req.query,
		listOptions(req.query, Module.SORT_SPEC),
		req.user,
		req.role
	);
	res.status(200).json({ data: rows, meta });
});

/**
 * @route   GET /api/v1/modules/:moduleId
 * @access  users with access to the module
 */
const getModule = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await moduleService.getModule(req.params.moduleId) });
});

/**
 * @desc    Create a module with its editor, teachers and classes
 * @route   POST /api/v1/modules
 * @access  admin
 */
const createModule = asyncHandler(async (req, res) => {
	await moduleService.createModule(req.body);
	res.status(201).json({ message: "Module created successfully" });
});

/**
 * @desc    Update the details, the teachers or the editor
 * @route   PUT /api/v1/modules/:moduleId
 * @access  admin
 */
const updateModule = asyncHandler(async (req, res) => {
	await moduleService.updateModule(req.params.moduleId, req.body);
	res.status(200).json({ message: "Module updated successfully" });
});

/**
 * @desc    Delete a module and all its content
 * @route   DELETE /api/v1/modules/:moduleId
 * @access  admin
 */
const deleteModule = asyncHandler(async (req, res) => {
	await moduleService.deleteModule(req.params.moduleId);
	res.status(204).send();
});

module.exports = { listModules, getModule, createModule, updateModule, deleteModule };
