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

/**
 * @openapi
 * tags:
 *   - name: Notifications
 *     description: >
 *       What happened for the signed-in user: a new quiz or assignment in one
 *       of their modules, a grade. Each user sees only their own.
 * components:
 *   schemas:
 *     Notification:
 *       type: object
 *       properties:
 *         id: { type: integer }
 *         type: { type: string, enum: [quiz, assignment, grade] }
 *         title: { type: string }
 *         body: { type: string, nullable: true }
 *         link: { type: string, nullable: true, description: "Page of the web app to open, relative to the user's home" }
 *         readAt: { type: string, format: date-time, nullable: true }
 *         createdAt: { type: string, format: date-time }
 *     UnreadCount:
 *       type: object
 *       properties:
 *         unread: { type: integer }
 *
 * /notifications:
 *   get:
 *     tags: [Notifications]
 *     summary: The latest notifications, newest first, and how many are unread
 *     parameters:
 *       - { name: limit, in: query, schema: { type: integer, minimum: 1, maximum: 50, default: 20 } }
 *       - { name: unread, in: query, schema: { type: boolean }, description: Only the unread ones }
 *     responses:
 *       200:
 *         description: The notifications
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data: { type: array, items: { $ref: "#/components/schemas/Notification" } }
 *                 meta: { $ref: "#/components/schemas/UnreadCount" }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *
 * /notifications/read-all:
 *   post:
 *     tags: [Notifications]
 *     summary: Mark every notification as read
 *     responses:
 *       200:
 *         description: Marked
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string }
 *                 meta: { $ref: "#/components/schemas/UnreadCount" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *
 * /notifications/{notificationId}/read:
 *   patch:
 *     tags: [Notifications]
 *     summary: Mark one notification as read
 *     parameters:
 *       - { name: notificationId, in: path, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: Marked
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string }
 *                 meta: { $ref: "#/components/schemas/UnreadCount" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 */

module.exports = router;
