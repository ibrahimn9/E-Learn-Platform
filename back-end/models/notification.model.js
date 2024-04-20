const db = require("../config/database");

/** In-app notifications of a user, newest first. */
class Notification {
	/**
	 * One notification for each user in `userIds`, in a single insert.
	 * @param {number[]} userIds
	 * @param {{ type: "quiz" | "assignment" | "grade", title: string, body?: string, link?: string }} notification
	 */
	static createForUsers(userIds, { type, title, body = null, link = null }) {
		if (userIds.length === 0) return Promise.resolve([{ affectedRows: 0 }]);
		return db.query("INSERT INTO notifications (user_id, type, title, body, link) VALUES ?", [
			userIds.map((userId) => [userId, type, title, body, link]),
		]);
	}

	/**
	 * A user's latest notifications, newest first, at most `limit`; only the unread ones with
	 * `unreadOnly`.
	 */
	static listForUser(userId, { limit, unreadOnly }) {
		return db.query(
			`SELECT id, type, title, body, link, read_at, created_at
			   FROM notifications
			  WHERE user_id = ? ${unreadOnly ? "AND read_at IS NULL" : ""}
			  ORDER BY created_at DESC, id DESC
			  LIMIT ?`,
			[userId, limit]
		);
	}

	/** How many of a user's notifications are unread, as a number. */
	static async unreadCount(userId) {
		const [[row]] = await db.execute(
			"SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND read_at IS NULL",
			[userId]
		);
		return Number(row.unread);
	}

	/** Marks one of the user's notifications read; 0 affected rows when it is not theirs. */
	static markRead(userId, id) {
		return db.execute(
			"UPDATE notifications SET read_at = COALESCE(read_at, NOW()) WHERE id = ? AND user_id = ?",
			[id, userId]
		);
	}

	/** Marks every unread notification of a user as read now. */
	static markAllRead(userId) {
		return db.execute("UPDATE notifications SET read_at = NOW() WHERE user_id = ? AND read_at IS NULL", [userId]);
	}

	/** Recipients of notification emails: verified accounts that did not turn them off. */
	static emailRecipients(userIds) {
		if (userIds.length === 0) return Promise.resolve([[]]);
		return db.query(
			`SELECT id, full_name, email, role
			   FROM users
			  WHERE id IN (?) AND is_verified = 1 AND email_notifications = 1`,
			[userIds]
		);
	}
}

module.exports = Notification;
