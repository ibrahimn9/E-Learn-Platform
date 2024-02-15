const asyncHandler = require("express-async-handler");
const resourceService = require("../services/resourceService");

/**
 * @desc    Resources, by description and type
 * @route   GET /api/v1/resources?description=&type=
 * @access  admin, teacher
 */
const listResources = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await resourceService.listResources(req.query) });
});

/**
 * @desc    Add a link to a module (http and https links only)
 * @route   POST /api/v1/resources
 * @access  teacher of the module
 */
const createResource = asyncHandler(async (req, res) => {
	const id = await resourceService.createResource(req.body);
	res.status(201).json({ message: "Resource added successfully", data: { id } });
});

/**
 * @route   GET /api/v1/resources/:resourceId
 * @access  users with access to the module
 */
const getResource = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await resourceService.getResource(req.params.resourceId) });
});

/**
 * @route   PUT /api/v1/resources/:resourceId
 * @access  teacher of the module
 */
const updateResource = asyncHandler(async (req, res) => {
	await resourceService.updateResource(req.params.resourceId, req.body);
	res.status(200).json({ message: "Resource updated successfully" });
});

/**
 * @route   DELETE /api/v1/resources/:resourceId
 * @access  teacher of the module
 */
const deleteResource = asyncHandler(async (req, res) => {
	await resourceService.deleteResource(req.params.resourceId);
	res.status(204).send();
});

/**
 * @route   GET /api/v1/modules/:moduleId/resources
 * @access  users with access to the module
 */
const listModuleResources = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await resourceService.resourcesOfModule(req.params.moduleId) });
});

module.exports = {
	listResources,
	createResource,
	getResource,
	updateResource,
	deleteResource,
	listModuleResources,
};
