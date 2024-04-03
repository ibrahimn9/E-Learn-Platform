const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { upload } = require("../middlewares/multer");
const { deleteChapter } = require("../controllers/chapterController");
const { addDocument } = require("../controllers/documentController");
const { documentValidator } = require("../validators/documentValidator");

// /api/v1/chapters (teachers of the chapter's module)
const router = validateIdParams(express.Router());
router.use(protect, allowedTo("teacher"));

const chapterAccess = requireModuleAccess(moduleOf.chapter("chapterId"));

router.delete("/:chapterId", chapterAccess, deleteChapter);
router.post(
  "/:chapterId/documents",
  chapterAccess,
  upload.single("file"),
  documentValidator,
  addDocument
);

/**
 * @openapi
 * tags:
 *   - name: Chapters
 *     description: The chapters of a module and their documents (teacher of the module)
 *
 * /chapters/{chapterId}:
 *   delete:
 *     tags: [Chapters]
 *     summary: Delete a chapter and its documents
 *     parameters:
 *       - { name: chapterId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *
 * /chapters/{chapterId}/documents:
 *   post:
 *     tags: [Chapters]
 *     summary: Upload a document into a chapter
 *     parameters:
 *       - { name: chapterId, in: path, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file, title, type]
 *             properties:
 *               file: { type: string, format: binary, description: "PDF, Office, text, image or archive, up to 25 MB" }
 *               title: { type: string, maxLength: 255 }
 *               type: { type: string, maxLength: 50, example: COUR, description: "The app sends COUR (lecture), TD (tutorial) or TP (lab)" }
 *               description: { type: string, maxLength: 5000 }
 *     responses:
 *       201: { description: Added }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 */

module.exports = router;
