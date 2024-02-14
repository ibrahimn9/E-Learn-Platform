const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError.js");
const Resource = require("../models/resource.model.js");

const createResource = asyncHandler(async (req, res, next) => {
  // validated by createResourceValidator (http(s) links only)
  const { description, type, link, idModule } = req.body;
  const [{ insertId }] = await new Resource(description || null, type, link, idModule).save();
  res.status(201).json({ message: "Resource added successfully", data: { id: insertId } });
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
  res.status(200).json({ message: "Resource updated successfully" });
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
