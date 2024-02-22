const db = require("../config/database");

/** Figures for the dashboards. */
class Stats {
	/** Platform-wide counters (admin). */
	static async counts() {
		const [[row]] = await db.query(
			`SELECT (SELECT COUNT(*) FROM users WHERE role = 'student') AS students,
			        (SELECT COUNT(*) FROM users WHERE role = 'teacher') AS teachers,
			        (SELECT COUNT(*) FROM users WHERE role = 'admin') AS admins,
			        (SELECT COUNT(*) FROM users WHERE is_verified = 0) AS pending_accounts,
			        (SELECT COUNT(*) FROM classes) AS classes,
			        (SELECT COUNT(*) FROM cohorts) AS cohorts,
			        (SELECT COUNT(*) FROM modules) AS modules,
			        (SELECT COUNT(*) FROM chapters) AS chapters,
			        (SELECT COUNT(*) FROM documents) AS documents,
			        (SELECT COUNT(*) FROM resources) AS resources,
			        (SELECT COUNT(*) FROM quizzes) AS quizzes,
			        (SELECT COUNT(*) FROM assignments) AS assignments,
			        (SELECT COUNT(*) FROM moocs WHERE status = 'ready') AS videos_ready,
			        (SELECT COUNT(*) FROM moocs WHERE status = 'processing') AS videos_processing,
			        (SELECT COUNT(*) FROM moocs WHERE status = 'failed') AS videos_failed`
		);
		return row;
	}

	/** Students of each class, and how many activated their account. */
	static studentsByClass() {
		return db.query(
			`SELECT cl.id, cl.name, cl.specialty,
			        COUNT(u.id) AS students,
			        COALESCE(SUM(u.is_verified), 0) AS verified
			   FROM classes cl
			   LEFT JOIN cohorts c ON c.class_id = cl.id
			   LEFT JOIN student_profiles sp ON sp.cohort_id = c.id
			   LEFT JOIN users u ON u.id = sp.user_id
			  GROUP BY cl.id, cl.name, cl.specialty
			  ORDER BY cl.name, cl.specialty`
		);
	}

	/** Quiz results and submissions per day since `since` (UTC dates). */
	static dailyActivity(since) {
		return db.query(
			`SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, SUM(quiz) AS quizzes, SUM(work) AS submissions
			   FROM (SELECT DATE(created_at) AS day, 1 AS quiz, 0 AS work FROM results WHERE created_at >= ?
			         UNION ALL
			         SELECT DATE(created_at), 0, 1 FROM submissions WHERE created_at >= ?) events
			  GROUP BY day`,
			[since, since]
		);
	}

	/** The modules a teacher teaches, with their number of students. */
	static teacherModules(teacherId) {
		return db.execute(
			`SELECT m.id, m.name,
			        (SELECT COUNT(DISTINCT sp.user_id)
			           FROM module_cohorts mc
			           JOIN student_profiles sp ON sp.cohort_id = mc.cohort_id
			          WHERE mc.module_id = m.id) AS students
			   FROM module_teachers mt
			   JOIN modules m ON m.id = mt.module_id
			  WHERE mt.teacher_id = ?
			  ORDER BY m.name`,
			[teacherId]
		);
	}

	/** Assignments of the teacher's modules: work handed in and graded. */
	static teacherAssignments(teacherId) {
		return db.execute(
			`SELECT a.id, a.name, a.module_id, a.time_end,
			        (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id) AS submitted,
			        (SELECT COUNT(*)
			           FROM submissions s
			           JOIN assignment_results ar
			             ON ar.assignment_id = s.assignment_id AND ar.student_id = s.student_id
			          WHERE s.assignment_id = a.id
			            AND (ar.grade IS NOT NULL OR ar.status IS NOT NULL)) AS graded
			   FROM assignments a
			   JOIN module_teachers mt ON mt.module_id = a.module_id
			  WHERE mt.teacher_id = ?`,
			[teacherId]
		);
	}

	/** Quizzes of the teacher's modules: how many took them and the mean score. */
	static teacherQuizzes(teacherId) {
		return db.execute(
			`SELECT q.id, q.quiz_name AS name, q.module_id, q.time_end,
			        (SELECT COUNT(*) FROM results r WHERE r.quiz_id = q.id) AS taken,
			        (SELECT AVG(r.score) FROM results r WHERE r.quiz_id = q.id) AS average_score,
			        COALESCE((SELECT SUM(qu.note) FROM questions qu WHERE qu.quiz_id = q.id), 0) AS total
			   FROM quizzes q
			   JOIN module_teachers mt ON mt.module_id = q.module_id
			  WHERE mt.teacher_id = ?`,
			[teacherId]
		);
	}
}

module.exports = Stats;
