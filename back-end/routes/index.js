const express = require("express");
const { health } = require("../controllers/healthController");

/**
 * Every API route, mounted under /api/v1 by app.js. Resources are plural
 * nouns; what belongs to a module is nested under /modules/:moduleId.
 */
const router = express.Router();

/**
 * @openapi
 * /health:
 *   get:
 *     tags: [Operations]
 *     summary: Liveness and readiness check
 *     description: For load balancers and monitoring. No session needed.
 *     security: []
 *     responses:
 *       200:
 *         description: The API runs and the database answers
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string, example: ok }
 *                 database: { type: string, example: up }
 *                 uptime: { type: integer, description: Seconds since the start }
 *       503: { description: The database does not answer (status degraded) }
 */
router.get("/health", health);

router.use("/auth", require("./authRoute"));
router.use("/users", require("./userRoute"));
router.use("/students", require("./studentRoute"));
router.use("/teachers", require("./teacherRoute"));
router.use("/classes", require("./classRoute"));
router.use("/cohorts", require("./cohortRoute"));
router.use("/modules", require("./moduleRoute"));
router.use("/chapters", require("./chapterRoute"));
router.use("/documents", require("./documentRoute"));
router.use("/moocs", require("./moocRoute"));
router.use("/resources", require("./resourceRoute"));
router.use("/quizzes", require("./quizRoute"));
router.use("/questions", require("./questionRoute"));
router.use("/assignments", require("./assignmentRoute"));
router.use("/submissions", require("./submissionRoute"));
router.use("/stats", require("./statsRoute"));
router.use("/notifications", require("./notificationRoute"));
router.use("/search", require("./searchRoute"));
router.use("/audit-log", require("./auditLogRoute"));

module.exports = router;
