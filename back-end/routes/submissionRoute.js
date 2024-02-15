const express = require("express");
const { protect, allowedTo } = require("../middlewares/auth");
const { listMySubmissions } = require("../controllers/submissionController");

// /api/v1/submissions (an assignment's: /assignments/:assignmentId/submissions)
const router = express.Router();

// every submission of the signed-in student
router.get("/mine", protect, allowedTo("student"), listMySubmissions);

module.exports = router;
