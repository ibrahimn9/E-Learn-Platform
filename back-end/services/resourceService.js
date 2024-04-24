/** External resources (links) attached to a module. */
const Resource = require("../models/resource.model");
const ApiError = require("../utils/ApiError");

/** The resource with this id. 404 when there is none. */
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

/** The resources of a module. */
const resourcesOfModule = async (moduleId) => {
	const [rows] = await Resource.findByModuleId(moduleId);
	return rows;
};

/** Changes the description and link of a resource. 404 when it does not exist. */
const updateResource = async (id, { description, link }) => {
	await getResource(id);
	await Resource.updateResource(description, link, id);
};

/** Deletes a resource. 404 when it does not exist. */
const deleteResource = async (id) => {
	await getResource(id);
	await Resource.deleteById(id);
};

module.exports = { getResource, createResource, listResources, resourcesOfModule, updateResource, deleteResource };
