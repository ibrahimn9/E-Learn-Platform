/** The figures of the admin and teacher dashboards. */
const Stats = require("../models/stats.model");

const DAY_MS = 24 * 3600 * 1000;
/** Weeks of activity shown on the admin dashboard. */
const ACTIVITY_WEEKS = 8;
/** Deadlines shown as coming up on the teacher dashboard. */
const UPCOMING_DAYS = 14;

/** Monday 00:00 UTC of the week of `date`. */
const weekStart = (date) => {
	const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
	const offset = (day.getUTCDay() + 6) % 7; // Monday = 0
	return new Date(day.getTime() - offset * DAY_MS);
};

/**
 * Daily counts ({ day: "2024-02-12", quizzes, submissions }) summed into
 * `weeks` weeks ending with the current one, oldest first; weeks without
 * activity are there with zeros.
 */
const weeklyActivity = (rows, now = new Date(), weeks = ACTIVITY_WEEKS) => {
	const current = weekStart(now);
	const buckets = Array.from({ length: weeks }, (_, i) => ({
		week: new Date(current.getTime() - (weeks - 1 - i) * 7 * DAY_MS).toISOString().slice(0, 10),
		quizzes: 0,
		submissions: 0,
	}));
	const byWeek = new Map(buckets.map((bucket) => [bucket.week, bucket]));
	for (const row of rows) {
		const bucket = byWeek.get(weekStart(new Date(`${row.day}T00:00:00Z`)).toISOString().slice(0, 10));
		if (!bucket) continue;
		bucket.quizzes += Number(row.quizzes);
		bucket.submissions += Number(row.submissions);
	}
	return buckets;
};

/**
 * The figures of the admin dashboard: the totals, the students of each class and the daily activity
 * of the last ACTIVITY_WEEKS weeks.
 */
const adminDashboard = async (now = new Date()) => {
	const since = weekStart(new Date(now.getTime() - (ACTIVITY_WEEKS - 1) * 7 * DAY_MS));
	const [counts, [classes], [activity]] = await Promise.all([
		Stats.counts(),
		Stats.studentsByClass(),
		Stats.dailyActivity(since),
	]);
	const numbers = Object.fromEntries(Object.entries(counts).map(([key, value]) => [key, Number(value)]));
	return {
		accounts: {
			students: numbers.students,
			teachers: numbers.teachers,
			admins: numbers.admins,
			pending: numbers.pendingAccounts,
		},
		content: {
			classes: numbers.classes,
			cohorts: numbers.cohorts,
			modules: numbers.modules,
			chapters: numbers.chapters,
			documents: numbers.documents,
			resources: numbers.resources,
			quizzes: numbers.quizzes,
			assignments: numbers.assignments,
			videos: {
				ready: numbers.videosReady,
				processing: numbers.videosProcessing,
				failed: numbers.videosFailed,
			},
		},
		classes: classes.map((row) => ({
			id: row.id,
			name: row.name,
			specialty: row.specialty,
			students: Number(row.students),
			verified: Number(row.verified),
		})),
		activity: weeklyActivity(activity, now),
	};
};

/** `part` as a rounded percentage of `whole`, or null when `whole` is 0. */
const percent = (part, whole) => (whole > 0 ? Math.round((part * 100) / whole) : null);

/**
 * Per module: students, how much of the expected work was handed in and
 * the mean quiz score (in % of the points); then the work waiting for a
 * grade and the deadlines of the next UPCOMING_DAYS days.
 */
const teacherDashboard = async (teacherId, now = new Date()) => {
	const [[modules], [assignments], [quizzes]] = await Promise.all([
		Stats.teacherModules(teacherId),
		Stats.teacherAssignments(teacherId),
		Stats.teacherQuizzes(teacherId),
	]);
	const moduleById = new Map(modules.map((module) => [module.id, module]));
	const moduleName = (id) => moduleById.get(id)?.name ?? "";
	const until = new Date(now.getTime() + UPCOMING_DAYS * DAY_MS);
	const isUpcoming = (timeEnd) => timeEnd && new Date(timeEnd) > now && new Date(timeEnd) <= until;

	return {
		modules: modules.map((module) => {
			const students = Number(module.students);
			const own = assignments.filter((a) => a.moduleId === module.id);
			const handedIn = own.reduce((sum, a) => sum + Number(a.submitted), 0);
			const taken = quizzes.filter((q) => q.moduleId === module.id && Number(q.taken) > 0);
			const quizShares = taken
				.filter((q) => Number(q.total) > 0)
				.map((q) => Number(q.averageScore) / Number(q.total));
			return {
				id: module.id,
				name: module.name,
				students,
				assignments: own.length,
				quizzes: quizzes.filter((q) => q.moduleId === module.id).length,
				submissionRate: percent(handedIn, own.length * students),
				quizAverage: quizShares.length
					? Math.round((quizShares.reduce((sum, share) => sum + share, 0) / quizShares.length) * 100)
					: null,
			};
		}),
		toGrade: assignments
			.map((a) => ({
				id: a.id,
				name: a.name,
				moduleId: a.moduleId,
				moduleName: moduleName(a.moduleId),
				waiting: Number(a.submitted) - Number(a.graded),
			}))
			.filter((a) => a.waiting > 0)
			.sort((a, b) => b.waiting - a.waiting),
		upcoming: [
			...assignments.filter((a) => isUpcoming(a.timeEnd)).map((a) => ({ type: "assignment", ...a })),
			...quizzes.filter((q) => isUpcoming(q.timeEnd)).map((q) => ({ type: "quiz", ...q })),
		]
			.map(({ type, id, name, moduleId, timeEnd }) => ({
				type,
				id,
				name,
				moduleId,
				moduleName: moduleName(moduleId),
				timeEnd,
			}))
			.sort((a, b) => new Date(a.timeEnd).getTime() - new Date(b.timeEnd).getTime()),
	};
};

module.exports = { adminDashboard, teacherDashboard, weeklyActivity, weekStart, ACTIVITY_WEEKS, UPCOMING_DAYS };
