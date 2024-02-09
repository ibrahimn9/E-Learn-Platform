const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError.js");
const Resource = require("../model/resource.model.js");

const createResource = asyncHandler(async (req, res, next) => {
  const { description, type, link, idModule } = req.body;
  const errors = [];
  if (!type || String(type).length > 20) errors.push("type is required (max 20 characters)");
  if (!link) errors.push("link is required");
  if (errors.length) return next(new ApiError(errors.join(", "), 400));

  // any database error now reaches the error middleware instead of a fake 201
  const [{ insertId }] = await new Resource(description || null, type, link, idModule).save();
  res.status(201).json({ message: "Resource Added", id: insertId });
});

const getResourceById = asyncHandler(async (req, res, next) => {
  const [[data]] = await Resource.findById(req.params.resourceId);
  if (!data) {
    return next(new ApiError("There is no Data", 404));
  }
  res.status(200).json({ data });
});

const getAllResources = asyncHandler(async (req, res, next) => {
  const { description, type } = req.query;
  const [data] = await Resource.fetchAll(description, type);
  if (!data) {
    return next(new ApiError("There is no Data", 404));
  }
  res.status(200).json({ data });
});

const updateResource = asyncHandler(async (req, res, next) => {
  const { description, link } = req.body;
  await Resource.updateResource(description, link, req.params.resourceId);
  res.status(200).json({ message: "resource Updated" });
});

const deleteResource = asyncHandler(async (req, res, next) => {
  const [[document]] = await Resource.findById(req.params.resourceId);
  if (!document) {
    return next(
      new ApiError(`No resource for this id ${req.params.resourceId}`, 404)
    );
  }
  await Resource.deleteById(req.params.resourceId);
  res.status(204).send();
});

const getAllResourcesByModuleId = asyncHandler(async (req, res, next) => {
  const [data] = await Resource.findByModuleId(req.params.moduleId);
  res.status(200).json({ data });
});

module.exports = {
  deleteResource,
  getAllResources,
  getResourceById,
  updateResource,
  createResource,
  getAllResourcesByModuleId,
};
