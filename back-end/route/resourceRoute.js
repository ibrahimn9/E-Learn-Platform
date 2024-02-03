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
const { protect, allowedTo } = authServices;

// Every resource route requires an authenticated user, teachers manage them
router.use(protect);

router
  .route("/")
  .post(allowedTo("teacher"), createResource)
  .get(getAllResources);
router
  .route("/:resourceId")
  .get(getResourceById)
  .put(allowedTo("teacher"), updateResource)
  .delete(allowedTo("teacher"), deleteResource);

router.get("/module/:moduleId", getAllResourcesByModuleId);

module.exports = router;
