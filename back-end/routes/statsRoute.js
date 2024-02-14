const express = require("express");
const { protect, allowedTo } = require("../controllers/authController");
const { getCount } = require("../controllers/documentController");

// /api/v1/stats (admins only): platform-wide counters for the dashboard
const router = express.Router();
router.get("/", protect, allowedTo("admin"), getCount);

module.exports = router;
