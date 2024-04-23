/**
 * What students are told about, in the app and by email: a new quiz or
 * assignment in one of their modules, and the grade of their work.
 *
 * Notifying never fails the request that caused it: the quiz is created
 * even if the notifications cannot be stored, and emails are sent by a
 * background job.
 */
const Notification = require("../models/notification.model");
const ModuleCohort = require("../models/moduleCohort.model");
const Module = require("../models/module.model");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

/** How many notifications a list returns at most. */
const MAX_LIST = 50;

/** The job queue, loaded on first use (it requires this service's callers). */
const enqueue = (name, data) => require("../jobs/queue").enqueue(name, data);

/**
 * A deadline as it reads in a notification ("Mon 4 Mar, 23:59 UTC"), or null when there is none.
 */
const deadlineText = (date) =>
	date
		? new Date(date).toLocaleString("en-GB", {
				weekday: "short",
				day: "numeric",
				month: "short",
				hour: "2-digit",
				minute: "2-digit",
				timeZone: "UTC",
				timeZoneName: "short",
			})
		: null;

/** Stores the notification for every user, then queues its email. */
const notify = async (userIds, notification) => {
	const ids = [...new Set(userIds)];
	if (ids.length === 0) return 0;
	await Notification.createForUsers(ids, notification);
	await enqueue("send-notification-emails", { userIds: ids, notification });
	return ids.length;
};

/** A trigger that logs its failure instead of failing the caller; resolves to the number notified. */
const safely =
	(type, trigger) =>
	async (...args) => {
		try {
			return await trigger(...args);
		} catch (err) {
			logger.error({ err, type }, "Notification failed");
			return 0;
		}
	};

/** The name of a module, or "your module" when it no longer exists. */
const moduleName = async (moduleId) => {
	const [[module]] = await Module.findById(moduleId);
	return module ? module.name : "your module";
};

/** The ids of the students of every cohort that follows the module. */
const studentsOf = async (moduleId) => {
	const [rows] = await ModuleCohort.getStudentIds(moduleId);
	return rows.map((row) => row.id);
};

/** A quiz was added to a module: its students are told, with the deadline. */
const quizCreated = safely("quiz", async ({ quizName, moduleId, timeEnd, duration }) => {
	const name = await moduleName(moduleId);
	return notify(await studentsOf(moduleId), {
		type: "quiz",
		title: `New quiz in ${name}: ${quizName}`,
		body: `${duration} minutes, to take before ${deadlineText(timeEnd)}.`,
		link: `modules/${moduleId}/quiz`,
	});
});

/** An assignment was added to a module. */
const assignmentCreated = safely("assignment", async ({ name, moduleId, timeEnd }) => {
	const module = await moduleName(moduleId);
	return notify(await studentsOf(moduleId), {
		type: "assignment",
		title: `New assignment in ${module}: ${name}`,
		body: timeEnd ? `To hand in before ${deadlineText(timeEnd)}.` : null,
		link: `modules/${moduleId}/assignments`,
	});
});

/** A student's work was graded (or the grade changed). */
const workGraded = safely("grade", async ({ studentId, assignment, grade, feedback, regraded }) => {
	const parts = [];
	if (grade !== null && grade !== undefined) parts.push(`Grade: ${grade} / ${assignment.maxGrade}.`);
	if (feedback) parts.push("Your teacher left feedback.");
	return notify([studentId], {
		type: "grade",
		title: `${regraded ? "Your grade was updated" : "Your work was graded"}: ${assignment.name}`,
		body: parts.join(" ") || null,
		link: "history",
	});
});

/**
 * The latest notifications of a user (20 by default, at most MAX_LIST; only the unread ones on
 * request) with their unread count.
 */
const list = async (userId, { limit = 20, unreadOnly = false } = {}) => {
	const [rows] = await Notification.listForUser(userId, {
		limit: Math.min(Math.max(Number(limit) || 20, 1), MAX_LIST),
		unreadOnly,
	});
	return { notifications: rows, unread: await Notification.unreadCount(userId) };
};

/**
 * Marks one notification of the user as read and returns the new unread count. 404 when it is not
 * theirs.
 */
const markRead = async (userId, id) => {
	const [{ affectedRows }] = await Notification.markRead(userId, id);
	if (!affectedRows) throw new ApiError(`No notification for this id ${id}`, 404);
	return { unread: await Notification.unreadCount(userId) };
};

/** Marks every notification of the user as read. */
const markAllRead = async (userId) => {
	await Notification.markAllRead(userId);
	return { unread: 0 };
};

module.exports = { quizCreated, assignmentCreated, workGraded, list, markRead, markAllRead, MAX_LIST };
