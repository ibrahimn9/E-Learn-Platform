const express = require("express");
const { audited, describe } = require("../middlewares/audit");
const { validateIdParams } = require("../validators/common");
const ApiError = require("../utils/ApiError");
const { protect, allowedTo } = require("../middlewares/auth");
const {
  listCohorts,
  getCohort,
  createCohort,
  updateCohort,
  deleteCohort,
  listCohortModules,
} = require("../controllers/cohortController");
const {
  createCohortValidator,
  editCohortValidator,
  searchCohortValidator,
} = require("../validators/cohortValidator");

// Students may only read the modules of their own cohort
const requireOwnCohort = (req, res, next) => {
  if (req.role === "student" && String(req.user.cohortId) !== String(req.params.cohortId)) {
    return next(new ApiError("You can only access your own cohort", 403));
  }
  next();
};

// /api/v1/cohorts
const router = validateIdParams(express.Router());
router.use(protect);

router.get("/:cohortId/modules", allowedTo("admin", "student"), requireOwnCohort, listCohortModules);

// Managing cohorts is reserved to admins
router.use(allowedTo("admin"));
const cohortName = (body) => [body.className, body.specialty, `G${body.groupNumber}`].filter(Boolean).join(" ");
router
  .route("/")
  .get(searchCohortValidator, listCohorts)
  .post(
    createCohortValidator,
    audited("cohort.create", {
      entityType: "cohort",
      describe: ({ body }) => `Created cohort ${cohortName(body)}`,
    }),
    createCohort
  );
router
  .route("/:cohortId")
  .get(getCohort)
  .put(
    editCohortValidator,
    audited("cohort.update", {
      entityType: "cohort",
      label: "cohort",
      idParam: "cohortId",
      describe: describe.updated("cohort"),
    }),
    updateCohort
  )
  .delete(
    audited("cohort.delete", {
      entityType: "cohort",
      label: "cohort",
      idParam: "cohortId",
      describe: describe.deleted("cohort"),
    }),
    deleteCohort
  );

/**
 * @openapi
 * tags:
 *   - name: Cohorts
 *     description: The groups of a class and their teachers
 *
 * /cohorts:
 *   get:
 *     tags: [Cohorts]
 *     summary: List the cohorts (admin)
 *     parameters:
 *       - { name: className, in: query, schema: { type: string } }
 *       - { name: specialty, in: query, schema: { type: string } }
 *       - { name: groupNumber, in: query, schema: { type: string } }
 *     responses:
 *       200: { description: The cohorts with their teachers }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *   post:
 *     tags: [Cohorts]
 *     summary: Create a cohort (admin)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [className, groupNumber]
 *             properties:
 *               className: { type: string, maxLength: 50, example: 2CS }
 *               specialty: { type: string, maxLength: 100 }
 *               groupNumber: { type: integer, minimum: 1, maximum: 99 }
 *               teachers: { type: array, items: { type: integer }, description: Ids of its teachers }
 *     responses:
 *       201: { description: Created }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /cohorts/{cohortId}:
 *   parameters:
 *     - { name: cohortId, in: path, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Cohorts]
 *     summary: One cohort (admin)
 *     responses:
 *       200: { description: The cohort }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   put:
 *     tags: [Cohorts]
 *     summary: Change the group number or the teachers of a cohort (admin)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [groupNumber]
 *             properties:
 *               groupNumber: { type: integer, minimum: 1, maximum: 99 }
 *               teachers: { type: array, items: { type: integer } }
 *     responses:
 *       200: { description: Updated }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   delete:
 *     tags: [Cohorts]
 *     summary: Delete a cohort (admin)
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *
 * /cohorts/{cohortId}/modules:
 *   get:
 *     tags: [Cohorts]
 *     summary: The modules of a cohort, with their chapters and documents
 *     description: For an admin, or a student of that cohort.
 *     parameters:
 *       - { name: cohortId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: The modules }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 */

module.exports = router;
