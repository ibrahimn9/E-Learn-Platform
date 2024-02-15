/** External resources (links) attached to a module. */
const Resource = require("../models/resource.model");
const ApiError = require("../utils/ApiError");

const getResource = async (id) => {
	const [[resource]] = await Resource.findById(id);
	if (!resource) throw new ApiError(`No resource for this id ${id}`, 404);
	return resource;
};

/** @returns {Promise<number>} the resource id */
const createResource = async ({ description, type, link, moduleId }) => {
	const [{ insertId }] = await new Resource(description || null, type, link, moduleId).save();
	return insertId;
};

/**
 * Resources by description and type.
 * @param {Record<string, any>} filters  query string fields (validated by the route)
 */
const listResources = async ({ description, type }) => {
	const [rows] = await Resource.fetchAll(description, type);
	return rows;
};

const resourcesOfModule = async (moduleId) => {
	const [rows] = await Resource.findByModuleId(moduleId);
	return rows;
};

const updateResource = async (id, { description, link }) => {
	await getResource(id);
	await Resource.updateResource(description, link, id);
};

const deleteResource = async (id) => {
	await getResource(id);
	await Resource.deleteById(id);
};

module.exports = { getResource, createResource, listResources, resourcesOfModule, updateResource, deleteResource };
