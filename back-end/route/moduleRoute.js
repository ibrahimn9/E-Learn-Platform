const express = require("express");
const router = express.Router();
const {
  createModule,
  deleteModule,
  getModuleAll,
  getModuleById,
  updateModule,
} = require("../controllers/moduleController");

const { createModuleValidator } = require("../utils/validator/moduleValidator");

const authServices = require("../controllers/authController");
const { protect, allowedTo } = authServices;
const { requireModuleAccess, moduleOf } = require("../middlewares/access");

// Reading modules requires an authenticated user
router.get("/", protect, allowedTo("admin", "teacher"), getModuleAll);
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
  .put(protect, allowedTo("admin"), updateModule);

module.exports = router;
