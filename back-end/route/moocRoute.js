const express = require("express");
const router = express.Router();

const {
	uploadMooc,
	getAllMooc,
	getMoocById,
	updateMooc,
	deleteMooc,
	getMoocByModule,
} = require("../controllers/moocsControllers");

const authServices = require("../controllers/authController");
const { videoUpload } = require("../middlewares/multer");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { protect, allowedTo } = authServices;

// Every MOOC route requires an authenticated user
router.use(protect);

// Teachers manage MOOCs
router.post("/upload", allowedTo("teacher"), videoUpload.single("mooc"), uploadMooc);
router.get("/", allowedTo("teacher", "admin"), getAllMooc);
router.get(
	"/module/:idModule",
	requireModuleAccess(moduleOf.param("idModule")),
	getMoocByModule
);
const moocAccess = requireModuleAccess(moduleOf.mooc("moocId"));
router
	.route("/:moocId")
	.get(moocAccess, getMoocById)
	.put(allowedTo("teacher"), moocAccess, updateMooc)
	.delete(allowedTo("teacher"), moocAccess, deleteMooc);

module.exports = router;
