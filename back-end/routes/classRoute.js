const express = require("express");
const { audited, describe } = require("../middlewares/audit");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const {
  listClasses,
  getClass,
  createClass,
  updateClass,
  deleteClass,
  deleteClassStudents,
} = require("../controllers/classController");
const {
  addSpecialtyValidator,
  updateSpecialtyValidator,
  searchClassValidator,
} = require("../validators/classValidator");

// /api/v1/classes (admins only)
const router = validateIdParams(express.Router());
router.use(protect, allowedTo("admin"));

const classAudit = (action, describeIt) =>
  audited(action, { entityType: "class", label: "class", idParam: "classId", describe: describeIt });
router
  .route("/")
  .get(searchClassValidator, listClasses)
  .post(
    addSpecialtyValidator,
    audited("class.create", {
      entityType: "class",
      describe: ({ body }) => `Added the specialty ${body.className} ${body.specialty}`,
    }),
    createClass
  );
router
  .route("/:classId")
  .get(getClass)
  .put(updateSpecialtyValidator, classAudit("class.update", describe.updated("class")), updateClass)
  .delete(classAudit("class.delete", describe.deleted("class")), deleteClass);
router.delete(
  "/:classId/students",
  classAudit("class.students.delete", ({ label }) => `Deleted every student of ${label}`),
  deleteClassStudents
);

/**
 * @openapi
 * tags:
 *   - name: Classes
 *     description: Years and specialties, such as 2CS or 3CS SIW (admin)
 *
 * /classes:
 *   get:
 *     tags: [Classes]
 *     summary: List the classes (admin)
 *     parameters:
 *       - { name: className, in: query, schema: { type: string } }
 *       - { name: specialty, in: query, schema: { type: string } }
 *     responses:
 *       200: { description: The classes }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *   post:
 *     tags: [Classes]
 *     summary: Add a specialty to a year (admin)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [className, specialty]
 *             properties:
 *               className: { type: string, enum: [2CS, 3CS] }
 *               specialty: { type: string, maxLength: 100, example: SIW }
 *     responses:
 *       201: { description: Created }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /classes/{classId}:
 *   parameters:
 *     - { name: classId, in: path, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Classes]
 *     summary: One class (admin)
 *     responses:
 *       200: { description: The class }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   put:
 *     tags: [Classes]
 *     summary: Rename the specialty of a class (admin)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [specialty]
 *             properties:
 *               specialty: { type: string, maxLength: 100 }
 *     responses:
 *       200: { description: Updated }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   delete:
 *     tags: [Classes]
 *     summary: Delete a class (admin)
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *
 * /classes/{classId}/students:
 *   delete:
 *     tags: [Classes]
 *     summary: Delete every student of a class (admin)
 *     parameters:
 *       - { name: classId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: The students were deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 */

module.exports = router;
