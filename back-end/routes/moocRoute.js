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

/**
 * @openapi
 * tags:
 *   - name: Videos
 *     description: >
 *       The videos (MOOCs) of a module. An upload is converted in the
 *       background to an H.264/AAC MP4 of at most 720p with a thumbnail: its
 *       `status` goes from `processing` to `ready` (or `failed`), and
 *       students only see the ready ones.
 *
 * /moocs:
 *   get:
 *     tags: [Videos]
 *     summary: Search the videos (teacher, admin)
 *     parameters:
 *       - { name: title, in: query, schema: { type: string } }
 *       - { name: description, in: query, schema: { type: string } }
 *       - { name: moduleId, in: query, schema: { type: integer } }
 *       - { name: sort, in: query, schema: { type: string, enum: [title, module, createdAt] } }
 *       - { $ref: "#/components/parameters/Order" }
 *       - { $ref: "#/components/parameters/Page" }
 *       - { $ref: "#/components/parameters/Limit" }
 *     responses:
 *       200:
 *         description: The videos
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data: { type: array, items: { type: object } }
 *                 meta: { $ref: "#/components/schemas/ListMeta" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *   post:
 *     tags: [Videos]
 *     summary: Upload a video (teacher of the module)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [mooc, videoTitle, videoDescription, moduleId]
 *             properties:
 *               mooc: { type: string, format: binary, description: "MP4, WebM, MKV, MOV or AVI, up to 500 MB" }
 *               videoTitle: { type: string, maxLength: 255 }
 *               videoDescription: { type: string, maxLength: 5000 }
 *               moduleId: { type: integer }
 *     responses:
 *       202:
 *         description: Received; it is available once processed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string }
 *                 data:
 *                   type: object
 *                   properties:
 *                     id: { type: integer }
 *                     status: { type: string, example: processing }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /moocs/{moocId}:
 *   parameters:
 *     - { name: moocId, in: path, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Videos]
 *     summary: One video
 *     responses:
 *       200: { description: The video }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   put:
 *     tags: [Videos]
 *     summary: Change the title or description of a video (teacher of the module)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string, maxLength: 255 }
 *               description: { type: string, maxLength: 5000 }
 *     responses:
 *       200: { description: Updated }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   delete:
 *     tags: [Videos]
 *     summary: Delete a video and its files (teacher of the module)
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *
 * /moocs/{moocId}/progress:
 *   put:
 *     tags: [Videos]
 *     summary: Save where the signed-in student is in a video (student)
 *     description: Playback resumes there; a video counts as watched from 90%.
 *     parameters:
 *       - { name: moocId, in: path, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [position]
 *             properties:
 *               position: { type: number, minimum: 0, maximum: 86400, description: Seconds from the start }
 *               completed: { type: boolean, description: Sent when the video ended }
 *     responses:
 *       200: { description: The saved progress }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 */

module.exports = router;
