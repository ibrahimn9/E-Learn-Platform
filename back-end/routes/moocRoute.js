const express = require("express");
const { validateIdParams } = require("../validators/common");
const router = express.Router();
validateIdParams(router);

const {
	uploadMooc,
	getAllMooc,
	getMoocById,
	updateMooc,
	deleteMooc,
	getMoocByModule,
} = require("../controllers/moocController");

const authServices = require("../controllers/authController");
const { videoUpload } = require("../middlewares/multer");
const {
	uploadMoocValidator,
	updateMoocValidator,
	searchMoocValidator,
} = require("../validators/moocValidator");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { protect, allowedTo } = authServices;

// Every MOOC route requires an authenticated user
router.use(protect);

// Teachers manage MOOCs
router.post("/upload", allowedTo("teacher"), videoUpload.single("mooc"), uploadMoocValidator, uploadMooc);
router.get("/", allowedTo("teacher", "admin"), searchMoocValidator, getAllMooc);
router.get(
	"/module/:idModule",
	requireModuleAccess(moduleOf.param("idModule")),
	getMoocByModule
);
const moocAccess = requireModuleAccess(moduleOf.mooc("moocId"));
router
	.route("/:moocId")
	.get(moocAccess, getMoocById)
	.put(allowedTo("teacher"), moocAccess, updateMoocValidator, updateMooc)
	.delete(allowedTo("teacher"), moocAccess, deleteMooc);

module.exports = router;
