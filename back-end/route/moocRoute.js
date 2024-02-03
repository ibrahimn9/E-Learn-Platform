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
const { protect, allowedTo } = authServices;

// Every MOOC route requires an authenticated user
router.use(protect);

// Teachers manage MOOCs
router.post("/upload", allowedTo("teacher"), uploadMooc);
router.get("/", getAllMooc);
router
	.route("/:moocId")
	.get(getMoocById)
	.put(allowedTo("teacher"), updateMooc)
	.delete(allowedTo("teacher"), deleteMooc);
router.get("/module/:idModule", getMoocByModule);

module.exports = router;
