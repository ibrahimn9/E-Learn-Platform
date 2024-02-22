const express = require("express");
const { query } = require("express-validator");
const validate = require("../middlewares/validator");
const { validateIdParams } = require("../validators/common");
const { protect } = require("../middlewares/auth");
const {
	listNotifications,
	markNotificationRead,
	markAllNotificationsRead,
} = require("../controllers/notificationController");
const { MAX_LIST } = require("../services/notificationService");

const listValidator = [
	query("limit")
		.optional()
		.isInt({ min: 1, max: MAX_LIST })
		.withMessage(`limit must be between 1 and ${MAX_LIST}`),
	query("unread").optional().isIn(["true", "false"]).withMessage("unread must be true or false"),
	validate,
];

// /api/v1/notifications: each user reads only their own
const router = validateIdParams(express.Router());
router.use(protect);

router.get("/", listValidator, listNotifications);
router.post("/read-all", markAllNotificationsRead);
router.patch("/:notificationId/read", markNotificationRead);

module.exports = router;
