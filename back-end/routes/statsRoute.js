const express = require("express");
const { protect, allowedTo } = require("../middlewares/auth");
const { getStats } = require("../controllers/statsController");

// /api/v1/stats (admins only): platform-wide counters for the dashboard
const router = express.Router();
router.get("/", protect, allowedTo("admin"), getStats);

module.exports = router;
