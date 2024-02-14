const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const {
  createResource,
  getResourceById,
  updateResource,
  deleteResource,
  getAllResources,
} = require("../controllers/resourceController");
const {
  createResourceValidator,
  updateResourceValidator,
  searchResourceValidator,
} = require("../validators/resourceValidator");

// /api/v1/resources (a module's links: GET /modules/:moduleId/resources)
const router = validateIdParams(express.Router());
router.use(protect);

const resourceAccess = requireModuleAccess(moduleOf.resource("resourceId"));

router
  .route("/")
  .get(allowedTo("teacher", "admin"), searchResourceValidator, getAllResources)
  .post(
    allowedTo("teacher"),
    createResourceValidator,
    requireModuleAccess(moduleOf.body("idModule")),
    createResource
  );
router
  .route("/:resourceId")
  .get(resourceAccess, getResourceById)
  .put(allowedTo("teacher"), resourceAccess, updateResourceValidator, updateResource)
  .delete(allowedTo("teacher"), resourceAccess, deleteResource);

module.exports = router;
