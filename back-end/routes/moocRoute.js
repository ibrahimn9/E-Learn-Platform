const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { videoUpload } = require("../middlewares/multer");
const {
  uploadMooc,
  searchMoocs,
  getMooc,
  updateMooc,
  deleteMooc,
} = require("../controllers/moocController");
const {
  uploadMoocValidator,
  updateMoocValidator,
  searchMoocValidator,
  videoProgressValidator,
} = require("../validators/moocValidator");
const { saveVideoProgress } = require("../controllers/progressController");

// /api/v1/moocs (a module's videos: GET /modules/:moduleId/moocs)
const router = validateIdParams(express.Router());
router.use(protect);

const moocAccess = requireModuleAccess(moduleOf.mooc("moocId"));

router
  .route("/")
  .get(allowedTo("teacher", "admin"), searchMoocValidator, searchMoocs)
  // module access is checked in the controller, once multer parsed moduleId
  .post(allowedTo("teacher"), videoUpload.single("mooc"), uploadMoocValidator, uploadMooc);
router
  .route("/:moocId")
  .get(moocAccess, getMooc)
  .put(allowedTo("teacher"), moocAccess, updateMoocValidator, updateMooc)
  .delete(allowedTo("teacher"), moocAccess, deleteMooc);

// The signed-in student's position in the video
router.put("/:moocId/progress", allowedTo("student"), moocAccess, videoProgressValidator, saveVideoProgress);

module.exports = router;
