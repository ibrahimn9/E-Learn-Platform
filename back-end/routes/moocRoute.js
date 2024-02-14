const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { videoUpload } = require("../middlewares/multer");
const {
  uploadMooc,
  getAllMooc,
  getMoocById,
  updateMooc,
  deleteMooc,
} = require("../controllers/moocController");
const {
  uploadMoocValidator,
  updateMoocValidator,
  searchMoocValidator,
} = require("../validators/moocValidator");

// /api/v1/moocs (a module's videos: GET /modules/:moduleId/moocs)
const router = validateIdParams(express.Router());
router.use(protect);

const moocAccess = requireModuleAccess(moduleOf.mooc("moocId"));

router
  .route("/")
  .get(allowedTo("teacher", "admin"), searchMoocValidator, getAllMooc)
  // module access is checked in the controller, once multer parsed idModule
  .post(allowedTo("teacher"), videoUpload.single("mooc"), uploadMoocValidator, uploadMooc);
router
  .route("/:moocId")
  .get(moocAccess, getMoocById)
  .put(allowedTo("teacher"), moocAccess, updateMoocValidator, updateMooc)
  .delete(allowedTo("teacher"), moocAccess, deleteMooc);

module.exports = router;
