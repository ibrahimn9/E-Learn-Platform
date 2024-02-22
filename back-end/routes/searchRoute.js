const express = require("express");
const { query } = require("express-validator");
const validate = require("../middlewares/validator");
const { protect } = require("../middlewares/auth");
const { search } = require("../controllers/searchController");
const { MIN_LENGTH, MAX_LENGTH } = require("../services/searchService");

// /api/v1/search: what the signed-in user can open, by text
const router = express.Router();

router.get(
	"/",
	protect,
	query("q")
		.isString()
		.withMessage("q is required")
		.bail()
		.trim()
		.isLength({ min: MIN_LENGTH, max: MAX_LENGTH })
		.withMessage(`Search for ${MIN_LENGTH} to ${MAX_LENGTH} characters`),
	validate,
	search
);

module.exports = router;
