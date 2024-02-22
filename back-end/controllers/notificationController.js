const asyncHandler = require("express-async-handler");
const notificationService = require("../services/notificationService");

/**
 * @desc    The user's notifications, newest first, and how many are unread
 * @route   GET /api/v1/notifications?limit=20&unread=true
 * @access  signed in
 */
const listNotifications = asyncHandler(async (req, res) => {
	const { notifications, unread } = await notificationService.list(req.user.id, {
		limit: Number(req.query.limit) || undefined,
		unreadOnly: req.query.unread === "true",
	});
	res.status(200).json({ data: notifications, meta: { unread } });
});

/**
 * @route   PATCH /api/v1/notifications/:notificationId/read
 * @access  the user it was sent to
 */
const markNotificationRead = asyncHandler(async (req, res) => {
	const meta = await notificationService.markRead(req.user.id, Number(req.params.notificationId));
	res.status(200).json({ message: "Notification read", meta });
});

/**
 * @route   POST /api/v1/notifications/read-all
 * @access  signed in
 */
const markAllNotificationsRead = asyncHandler(async (req, res) => {
	const meta = await notificationService.markAllRead(req.user.id);
	res.status(200).json({ message: "All notifications read", meta });
});

module.exports = { listNotifications, markNotificationRead, markAllNotificationsRead };
