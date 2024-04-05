const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const {
  createResource,
  getResource,
  updateResource,
  deleteResource,
  listResources,
} = require("../controllers/resourceController");
const {
  createResourceValidator,
  updateResourceValidator,
  searchResourceValidator,
} = require("../validators/resourceValidator");

// /api/v1/resources (a module's links: GET /modules/:moduleId/resources)
const router = validateIdParams(express.Router());
router.use(protect);

const resourceAccess = requireModuleAccess(moduleOf.resource("resourceId"));

router
  .route("/")
  .get(allowedTo("teacher", "admin"), searchResourceValidator, listResources)
  .post(
    allowedTo("teacher"),
    createResourceValidator,
    requireModuleAccess(moduleOf.body("moduleId")),
    createResource
  );
router
  .route("/:resourceId")
  .get(resourceAccess, getResource)
  .put(allowedTo("teacher"), resourceAccess, updateResourceValidator, updateResource)
  .delete(allowedTo("teacher"), resourceAccess, deleteResource);

/**
 * @openapi
 * tags:
 *   - name: Resources
 *     description: External links shared with a module (YouTube videos, playlists, channels, other sites)
 *
 * /resources:
 *   get:
 *     tags: [Resources]
 *     summary: Search the resources (teacher, admin)
 *     parameters:
 *       - { name: description, in: query, schema: { type: string } }
 *       - { name: type, in: query, schema: { type: string } }
 *     responses:
 *       200: { description: The resources }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *   post:
 *     tags: [Resources]
 *     summary: Share a link with a module (teacher of the module)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, link, moduleId]
 *             properties:
 *               type: { type: string, maxLength: 20, example: ytVd, description: "The app sends ytVd, ytPl, ytCh or ot" }
 *               link: { type: string, format: uri, maxLength: 1000, description: An http or https address }
 *               description: { type: string, maxLength: 5000 }
 *               moduleId: { type: integer }
 *     responses:
 *       201:
 *         description: Shared
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string }
 *                 data: { type: object, properties: { id: { type: integer } } }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /resources/{resourceId}:
 *   parameters:
 *     - { name: resourceId, in: path, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Resources]
 *     summary: One resource
 *     responses:
 *       200: { description: The resource }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   put:
 *     tags: [Resources]
 *     summary: Change a resource (teacher of the module)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               link: { type: string, format: uri, maxLength: 1000 }
 *               description: { type: string, maxLength: 5000 }
 *     responses:
 *       200: { description: Updated }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   delete:
 *     tags: [Resources]
 *     summary: Delete a resource (teacher of the module)
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 */

module.exports = router;
