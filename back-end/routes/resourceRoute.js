const express = require("express");
const { validateIdParams } = require("../validators/common");
const router = express.Router();
validateIdParams(router);

const {
  createResource,
  getResourceById,
  updateResource,
  deleteResource,
  getAllResources,
  getAllResourcesByModuleId,
} = require("../controllers/resourceController");

const authServices = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const {
  createResourceValidator,
  updateResourceValidator,
  searchResourceValidator,
} = require("../validators/resourceValidator");
const { protect, allowedTo } = authServices;

// Every resource route requires an authenticated user, teachers manage them
router.use(protect);

router
  .route("/")
  .post(
    allowedTo("teacher"),
    createResourceValidator,
    requireModuleAccess(moduleOf.body("idModule")),
    createResource
  )
  .get(allowedTo("teacher", "admin"), searchResourceValidator, getAllResources);

router.get(
  "/module/:moduleId",
  requireModuleAccess(moduleOf.param("moduleId")),
  getAllResourcesByModuleId
);

const resourceAccess = requireModuleAccess(moduleOf.resource("resourceId"));
router
  .route("/:resourceId")
  .get(resourceAccess, getResourceById)
  .put(allowedTo("teacher"), resourceAccess, updateResourceValidator, updateResource)
  .delete(allowedTo("teacher"), resourceAccess, deleteResource);

module.exports = router;
