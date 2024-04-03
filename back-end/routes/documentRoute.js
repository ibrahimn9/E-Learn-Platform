const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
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

/**
 * @openapi
 * tags:
 *   - name: Documents
 *     description: The files of a chapter
 *
 * /documents/{documentId}:
 *   delete:
 *     tags: [Documents]
 *     summary: Delete a document (teacher of the module)
 *     parameters:
 *       - { name: documentId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *
 * /documents/{documentId}/progress:
 *   parameters:
 *     - { name: documentId, in: path, required: true, schema: { type: integer } }
 *   put:
 *     tags: [Documents]
 *     summary: Mark a document as finished (student)
 *     responses:
 *       204: { description: Marked }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *   delete:
 *     tags: [Documents]
 *     summary: Mark a document as not finished (student)
 *     responses:
 *       204: { description: Unmarked }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 */

module.exports = router;
