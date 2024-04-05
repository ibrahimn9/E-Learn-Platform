const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { requireModuleAccess, moduleOf } = require("../middlewares/access");
const {
  searchQuizzes,
  createQuiz,
  getQuiz,
  updateQuiz,
  deleteQuiz,
  listMyQuizzes,
} = require("../controllers/quizController");
const {
  listQuestions,
  addQuestion,
  addQuestions,
  importQuestions,
} = require("../controllers/questionController");
const { startAttempt, submitResult, listQuizResults, getReview } = require("../controllers/resultController");
const {
  createQuizValidator,
  editQuizValidator,
  searchQuizValidator,
} = require("../validators/quizValidator");
const {
  addQuestionValidator,
  addQuestionsValidator,
  importQuestionsValidator,
} = require("../validators/questionValidator");
const { submitResultValidator, reviewValidator } = require("../validators/resultValidator");

// /api/v1/quizzes (a module's quizzes: GET /modules/:moduleId/quizzes)
const router = validateIdParams(express.Router());
router.use(protect);

router
  .route("/")
  .get(allowedTo("teacher", "admin"), searchQuizValidator, searchQuizzes)
  .post(
    allowedTo("teacher"),
    createQuizValidator,
    requireModuleAccess(moduleOf.body("moduleId")),
    createQuiz
  );
// every quiz of the signed-in student, across modules
router.get("/mine", allowedTo("student"), listMyQuizzes);

// Everything below /:quizId needs access to the quiz's module
router.use("/:quizId", requireModuleAccess(moduleOf.quiz("quizId")));

router
  .route("/:quizId")
  .get(getQuiz)
  .put(allowedTo("teacher"), editQuizValidator, updateQuiz)
  .delete(allowedTo("teacher"), deleteQuiz);

// The teacher's view of the questions, with the right answers
router
  .route("/:quizId/questions")
  .get(allowedTo("teacher", "admin"), listQuestions)
  .post(allowedTo("teacher"), addQuestionValidator, addQuestion);
router.post("/:quizId/questions/bulk", allowedTo("teacher"), addQuestionsValidator, addQuestions);
// copies of questions from the bank (GET /modules/:moduleId/questions)
router.post("/:quizId/questions/import", allowedTo("teacher"), importQuestionsValidator, importQuestions);

// A student starts (or resumes) an attempt: the questions without answers
// and the seconds left. A teacher may preview the student view.
router.post("/:quizId/attempt", allowedTo("student", "teacher"), startAttempt);

router
  .route("/:quizId/results")
  .get(allowedTo("teacher", "admin"), listQuizResults)
  .post(allowedTo("student"), submitResultValidator, submitResult);

// The answers next to the right ones: a student's own after the deadline,
// any student's for the teacher (?studentId=)
router.get("/:quizId/review", allowedTo("student", "teacher", "admin"), reviewValidator, getReview);

/**
 * @openapi
 * tags:
 *   - name: Quizzes
 *     description: >
 *       Timed quizzes. A student has one attempt: the timer starts on the
 *       server when they open the quiz, and answers sent after the time
 *       or the deadline are refused. Everything under `/quizzes/{quizId}`
 *       needs access to the quiz's module.
 * components:
 *   schemas:
 *     QuizSettings:
 *       type: object
 *       properties:
 *         shuffleQuestions: { type: boolean, description: Each student gets the questions in their own order }
 *         shuffleOptions: { type: boolean, description: "The options are mixed for each student (not true or false)" }
 *         reviewAfterDeadline: { type: boolean, description: Students may review their answers once the deadline passed }
 *     QuestionInput:
 *       type: object
 *       properties:
 *         type: { type: string, enum: [multiple, single, true_false, short_answer], default: multiple }
 *         note: { type: number, minimum: 0, maximum: 100, description: Points of the question }
 *         options:
 *           type: array
 *           maxItems: 10
 *           description: >
 *             The choices with the right ones marked; for `true_false` the
 *             two options True and False; for `short_answer` the accepted answers.
 *           items:
 *             type: object
 *             required: [text]
 *             properties:
 *               text: { type: string }
 *               isCorrect: { type: boolean }
 *
 * /quizzes:
 *   get:
 *     tags: [Quizzes]
 *     summary: Search the quizzes (teacher, admin)
 *     parameters:
 *       - { name: quizName, in: query, schema: { type: string } }
 *       - { name: moduleId, in: query, schema: { type: integer } }
 *       - { name: sort, in: query, schema: { type: string, enum: [name, deadline, createdAt] } }
 *       - { $ref: "#/components/parameters/Order" }
 *       - { $ref: "#/components/parameters/Page" }
 *       - { $ref: "#/components/parameters/Limit" }
 *     responses:
 *       200:
 *         description: The quizzes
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
 *     tags: [Quizzes]
 *     summary: Create a quiz (teacher of the module)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             allOf:
 *               - $ref: "#/components/schemas/QuizSettings"
 *               - type: object
 *                 required: [quizName, moduleId, duration, endTime]
 *                 properties:
 *                   quizName: { type: string, maxLength: 255 }
 *                   moduleId: { type: integer }
 *                   duration: { type: integer, minimum: 1, maximum: 600, description: Minutes a student has once they open it }
 *                   endTime: { type: string, format: date-time, description: The deadline; it must leave the full duration from now }
 *     responses:
 *       201:
 *         description: Created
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
 * /quizzes/mine:
 *   get:
 *     tags: [Quizzes]
 *     summary: Every quiz of the signed-in student (student)
 *     responses:
 *       200: { description: The quizzes }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /quizzes/{quizId}:
 *   parameters:
 *     - { name: quizId, in: path, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Quizzes]
 *     summary: One quiz
 *     responses:
 *       200: { description: The quiz }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   put:
 *     tags: [Quizzes]
 *     summary: Edit a quiz (teacher of the module)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             allOf:
 *               - $ref: "#/components/schemas/QuizSettings"
 *               - type: object
 *                 properties:
 *                   quizName: { type: string, maxLength: 255 }
 *                   duration: { type: integer, minimum: 1, maximum: 600 }
 *                   timeEnd: { type: string, format: date-time }
 *     responses:
 *       200: { description: Updated }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *   delete:
 *     tags: [Quizzes]
 *     summary: Delete a quiz (teacher of the module)
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *
 * /quizzes/{quizId}/questions:
 *   parameters:
 *     - { name: quizId, in: path, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Quizzes]
 *     summary: The questions with their right answers (teacher, admin)
 *     responses:
 *       200: { description: The questions and the quiz's settings }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *   post:
 *     tags: [Quizzes]
 *     summary: Add a question (teacher of the module)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             allOf:
 *               - $ref: "#/components/schemas/QuestionInput"
 *               - type: object
 *                 required: [questionText, options]
 *                 properties:
 *                   questionText: { type: string, maxLength: 5000 }
 *     responses:
 *       201: { description: Added }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /quizzes/{quizId}/questions/bulk:
 *   post:
 *     tags: [Quizzes]
 *     summary: Add several questions at once (teacher of the module)
 *     parameters:
 *       - { name: quizId, in: path, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [questions, options]
 *             properties:
 *               questions:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 100
 *                 items:
 *                   type: object
 *                   required: [text]
 *                   properties:
 *                     text: { type: string, maxLength: 5000 }
 *                     type: { type: string, enum: [multiple, single, true_false, short_answer] }
 *                     note: { type: number, minimum: 0, maximum: 100 }
 *               options:
 *                 type: array
 *                 description: One option list per question, in the same order
 *                 items: { $ref: "#/components/schemas/QuestionInput/properties/options" }
 *     responses:
 *       201: { description: Added }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /quizzes/{quizId}/questions/import:
 *   post:
 *     tags: [Quizzes]
 *     summary: Copy questions from the module's question bank (teacher of the module)
 *     parameters:
 *       - { name: quizId, in: path, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [questionIds]
 *             properties:
 *               questionIds: { type: array, minItems: 1, maxItems: 100, items: { type: integer } }
 *     responses:
 *       201:
 *         description: Copied
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string }
 *                 data: { type: object, properties: { count: { type: integer } } }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /quizzes/{quizId}/attempt:
 *   post:
 *     tags: [Quizzes]
 *     summary: Open a quiz (student) or preview it (teacher)
 *     description: >
 *       The questions without their answers, in the student's order when the
 *       quiz shuffles them, and the seconds left: the first call starts the
 *       timer, later ones resume it.
 *     parameters:
 *       - { name: quizId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: The questions to answer
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     questions: { type: array, items: { type: object } }
 *                     scoreTotal: { type: number }
 *                     secondsLeft: { type: integer, nullable: true, description: null for a teacher }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /quizzes/{quizId}/results:
 *   parameters:
 *     - { name: quizId, in: path, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Quizzes]
 *     summary: Every student's score (teacher, admin)
 *     responses:
 *       200: { description: The results }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *   post:
 *     tags: [Quizzes]
 *     summary: Send the answers (student)
 *     description: Once, within the time and before the deadline. Questions left out count as unanswered.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               responses:
 *                 type: array
 *                 maxItems: 500
 *                 items:
 *                   type: object
 *                   required: [questionId]
 *                   properties:
 *                     questionId: { type: integer }
 *                     userOptions: { type: array, maxItems: 20, items: { type: integer }, description: Ids of the ticked options }
 *                     answer: { type: string, maxLength: 1000, description: The text of a short answer }
 *     responses:
 *       200:
 *         description: The score
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string, example: You got 7 of 10 }
 *                 data: { type: object, properties: { score: { type: number }, total: { type: number } } }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /quizzes/{quizId}/review:
 *   get:
 *     tags: [Quizzes]
 *     summary: The answers given next to the right ones
 *     description: >
 *       A student reviews their own once the deadline passed, when the quiz
 *       allows it; a teacher of the module or an admin names the student.
 *     parameters:
 *       - { name: quizId, in: path, required: true, schema: { type: integer } }
 *       - { name: studentId, in: query, schema: { type: integer }, description: Required for teachers and admins }
 *     responses:
 *       200: { description: The review }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 */

module.exports = router;
