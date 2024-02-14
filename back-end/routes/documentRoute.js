const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../controllers/authController");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { deleteDocument } = require("../controllers/documentController");
const {
  markDocumentFinished,
  unmarkDocumentFinished,
} = require("../controllers/progressController");

// /api/v1/documents
const router = validateIdParams(express.Router());
router.use(protect);

const documentAccess = requireModuleAccess(moduleOf.document("documentId"));

router.delete("/:documentId", allowedTo("teacher"), documentAccess, deleteDocument);

// A student marks a document as read (PUT) or unread (DELETE)
router
  .route("/:documentId/progress")
  .all(allowedTo("student"), documentAccess)
  .put(markDocumentFinished)
  .delete(unmarkDocumentFinished);

module.exports = router;
