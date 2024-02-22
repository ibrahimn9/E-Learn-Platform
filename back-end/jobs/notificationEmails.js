/**
 * The background job that emails a notification to the users who keep
 * notification emails on. One failed address is logged and skipped: a
 * retry of the whole job would send the email twice to the others.
 */
const config = require("../config/index");
const Notification = require("../models/notification.model");
const { sendTemplateEmail } = require("../utils/mailer");
const logger = require("../utils/logger");

/** The page of the web app a notification leads to, for a user. */
const appUrl = (user, link) => {
	const area = `${config.frontendUrl}/${user.role}/${user.id}`;
	return link ? `${area}/${link}` : area;
};

/**
 * @param {{ userIds: number[], notification: { title: string, body?: string|null, link?: string|null } }} data
 * @returns {Promise<{ sent: number, failed: number }>}
 */
const sendNotificationEmails = async ({ userIds, notification }) => {
	const [recipients] = await Notification.emailRecipients(userIds);
	let sent = 0;
	let failed = 0;
	for (const user of recipients) {
		try {
			await sendTemplateEmail({
				to: user.email,
				subject: notification.title,
				template: "notification",
				data: {
					fullName: user.fullName,
					title: notification.title,
					body: notification.body || "",
					actionUrl: appUrl(user, notification.link),
					settingsUrl: appUrl(user, "profile"),
				},
			});
			sent += 1;
		} catch (err) {
			failed += 1;
			logger.warn({ err, userId: user.id }, "Notification email not sent");
		}
	}
	return { sent, failed };
};

module.exports = { sendNotificationEmails, appUrl };
