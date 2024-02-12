const express = require("express");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const {
	getModuleProgress,
	markDocumentFinished,
	unmarkDocumentFinished,
} = require("../controllers/progressController");

const router = express.Router();

router.use(protect, allowedTo("student"));

// /api/v1/progress/module/:moduleId
router.get(
	"/module/:moduleId",
	requireModuleAccess(moduleOf.param("moduleId")),
	getModuleProgress
);

// /api/v1/progress/documents/:documentId
router
	.route("/documents/:documentId")
	.all(requireModuleAccess(moduleOf.document("documentId")))
	.put(markDocumentFinished)
	.delete(unmarkDocumentFinished);

module.exports = router;
