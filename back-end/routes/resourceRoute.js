const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const {
  createResource,
  getResource,
  updateResource,
  deleteResource,
  listResources,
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
  .get(allowedTo("teacher", "admin"), searchResourceValidator, listResources)
  .post(
    allowedTo("teacher"),
    createResourceValidator,
    requireModuleAccess(moduleOf.body("moduleId")),
    createResource
  );
router
  .route("/:resourceId")
  .get(resourceAccess, getResource)
  .put(allowedTo("teacher"), resourceAccess, updateResourceValidator, updateResource)
  .delete(allowedTo("teacher"), resourceAccess, deleteResource);

module.exports = router;
