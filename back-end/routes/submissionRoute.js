const express = require("express");
const { protect, allowedTo } = require("../middlewares/auth");
const { listMySubmissions } = require("../controllers/submissionController");

// /api/v1/submissions (an assignment's: /assignments/:assignmentId/submissions)
const router = express.Router();

// every submission of the signed-in student
router.get("/mine", protect, allowedTo("student"), listMySubmissions);

/**
 * @openapi
 * /submissions/mine:
 *   get:
 *     tags: [Assignments]
 *     summary: Every submission of the signed-in student, with its grade (student)
 *     responses:
 *       200: { description: The submissions }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 */

module.exports = router;
