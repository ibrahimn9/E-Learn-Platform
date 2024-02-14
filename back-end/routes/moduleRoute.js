const express = require("express");
const { validateIdParams } = require("../validators/common");
const router = express.Router();
validateIdParams(router);
const {
  createModule,
  deleteModule,
  getModuleAll,
  getModuleById,
  updateModule,
} = require("../controllers/moduleController");

const {
  createModuleValidator,
  updateModuleValidator,
  searchModuleValidator,
} = require("../validators/moduleValidator");

const authServices = require("../controllers/authController");
const { protect, allowedTo } = authServices;
const { requireModuleAccess, moduleOf } = require("../middlewares/access");

// Reading modules requires an authenticated user
router.get("/", protect, allowedTo("admin", "teacher"), searchModuleValidator, getModuleAll);
router.get(
  "/:moduleId",
  protect,
  requireModuleAccess(moduleOf.param("moduleId")),
  getModuleById
);
// Managing modules is reserved to admins
router.post("/", protect, allowedTo("admin"), createModuleValidator, createModule);
router
  .route("/:moduleId")
  .delete(protect, allowedTo("admin"), deleteModule)
  .put(protect, allowedTo("admin"), updateModuleValidator, updateModule);

module.exports = router;
