const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const {
	getModuleProgress,
	markDocumentFinished,
	unmarkDocumentFinished,
} = require("../controllers/progressController");

const router = express.Router();
validateIdParams(router);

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
