const express = require("express");
const router = express.Router();

const {
  createResource,
  getResourceById,
  updateResource,
  deleteResource,
  getAllResources,
  getAllResourcesByModuleId,
} = require("../controllers/resourceControllers");

const authServices = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { protect, allowedTo } = authServices;

// Every resource route requires an authenticated user, teachers manage them
router.use(protect);

router
  .route("/")
  .post(allowedTo("teacher"), requireModuleAccess(moduleOf.body("idModule")), createResource)
  .get(allowedTo("teacher", "admin"), getAllResources);

router.get(
  "/module/:moduleId",
  requireModuleAccess(moduleOf.param("moduleId")),
  getAllResourcesByModuleId
);

const resourceAccess = requireModuleAccess(moduleOf.resource("resourceId"));
router
  .route("/:resourceId")
  .get(resourceAccess, getResourceById)
  .put(allowedTo("teacher"), resourceAccess, updateResource)
  .delete(allowedTo("teacher"), resourceAccess, deleteResource);

module.exports = router;
