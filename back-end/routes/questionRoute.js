const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const { updateQuestion, deleteQuestion } = require("../controllers/questionController");
const { updateQuestionValidator } = require("../validators/questionValidator");

// /api/v1/questions (a quiz's questions: /quizzes/:quizId/questions)
const router = validateIdParams(express.Router());
router.use(protect, allowedTo("teacher"));

const questionAccess = requireModuleAccess(moduleOf.question("questionId"));

router
  .route("/:questionId")
  .put(questionAccess, updateQuestionValidator, updateQuestion)
  .delete(questionAccess, deleteQuestion);

/**
 * @openapi
 * /questions/{questionId}:
 *   parameters:
 *     - { name: questionId, in: path, required: true, schema: { type: integer } }
 *   put:
 *     tags: [Quizzes]
 *     summary: Edit a question (teacher of the module)
 *     description: Send only what changes; new options replace all the old ones.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             allOf:
 *               - $ref: "#/components/schemas/QuestionInput"
 *               - type: object
 *                 properties:
 *                   questionText: { type: string, maxLength: 5000 }
 *     responses:
 *       200: { description: Updated }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   delete:
 *     tags: [Quizzes]
 *     summary: Delete a question (teacher of the module)
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 */

module.exports = router;
