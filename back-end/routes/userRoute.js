const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../controllers/authController");
const { getUserAll, getUserById } = require("../controllers/userController");
const { searchUserValidator } = require("../validators/userValidator");

// /api/v1/users (admins only)
const router = validateIdParams(express.Router());
router.use(protect, allowedTo("admin"));

router.get("/", searchUserValidator, getUserAll);
router.get("/:userId", getUserById);

module.exports = router;
