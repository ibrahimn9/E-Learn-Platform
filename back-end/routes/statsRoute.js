const express = require("express");
const { protect, allowedTo } = require("../middlewares/auth");
const { getStats } = require("../controllers/statsController");

// /api/v1/stats (admins only): the admin dashboard (accounts, content,
// students by class, weekly activity)
const router = express.Router();
router.get("/", protect, allowedTo("admin"), getStats);

/**
 * @openapi
 * tags:
 *   - name: Statistics
 *     description: Dashboard figures
 * components:
 *   schemas:
 *     AdminDashboard:
 *       type: object
 *       properties:
 *         accounts:
 *           type: object
 *           properties:
 *             students: { type: integer }
 *             teachers: { type: integer }
 *             admins: { type: integer }
 *             pending: { type: integer, description: Accounts not activated yet }
 *         content:
 *           type: object
 *           description: "How many classes, cohorts, modules, chapters, documents, resources, quizzes and assignments there are"
 *           additionalProperties: { type: integer }
 *           properties:
 *             videos:
 *               type: object
 *               properties:
 *                 ready: { type: integer }
 *                 processing: { type: integer }
 *                 failed: { type: integer }
 *         classes:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id: { type: integer }
 *               name: { type: string }
 *               specialty: { type: string }
 *               students: { type: integer }
 *               verified: { type: integer, description: Students whose account is activated }
 *         activity:
 *           type: array
 *           description: The last 8 weeks, oldest first; quiet weeks count zero
 *           items:
 *             type: object
 *             properties:
 *               week: { type: string, format: date, description: The Monday the week starts }
 *               quizzes: { type: integer, description: Quizzes taken }
 *               submissions: { type: integer, description: Assignments handed in }
 *
 * /stats:
 *   get:
 *     tags: [Statistics]
 *     summary: The admin dashboard (admin)
 *     responses:
 *       200:
 *         description: The figures
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data: { $ref: "#/components/schemas/AdminDashboard" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 */

module.exports = router;
