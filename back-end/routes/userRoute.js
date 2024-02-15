const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { listUsers, getUser } = require("../controllers/userController");
const { searchUserValidator } = require("../validators/userValidator");

// /api/v1/users (admins only)
const router = validateIdParams(express.Router());
router.use(protect, allowedTo("admin"));

router.get("/", searchUserValidator, listUsers);
router.get("/:userId", getUser);

module.exports = router;
