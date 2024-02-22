const express = require("express");
const { protect, allowedTo } = require("../middlewares/auth");
const { getStats } = require("../controllers/statsController");

// /api/v1/stats (admins only): the admin dashboard (accounts, content,
// students by class, weekly activity)
const router = express.Router();
router.get("/", protect, allowedTo("admin"), getStats);

module.exports = router;
