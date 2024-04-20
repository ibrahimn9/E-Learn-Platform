const db = require("../config/database");

/** What a module's gradebook is made of: its students, quizzes, assignments and marks. */
class Gradebook {
	/** The students of the cohorts that take the module. */
	static students(moduleId) {
		return db.execute(
			`SELECT DISTINCT u.id, u.full_name, u.email, c.group_number
			   FROM module_cohorts mc
			   JOIN cohorts c ON c.id = mc.cohort_id
			   JOIN student_profiles sp ON sp.cohort_id = c.id
			   JOIN users u ON u.id = sp.user_id
			  WHERE mc.module_id = ?
			  ORDER BY c.group_number, u.full_name`,
			[moduleId]
		);
	}

	/** The module's quizzes with the points they are marked on. */
	static quizzes(moduleId) {
		return db.execute(
			`SELECT q.id, q.quiz_name AS name, q.time_end,
			        COALESCE((SELECT SUM(qu.note) FROM questions qu WHERE qu.quiz_id = q.id), 0) AS total
			   FROM quizzes q
			  WHERE q.module_id = ?
			  ORDER BY q.time_end IS NULL, q.time_end, q.id`,
			[moduleId]
		);
	}

	/** The assignments of a module, by deadline (those without one last). */
	static assignments(moduleId) {
		return db.execute(
			`SELECT a.id, a.name, a.time_end, a.max_grade
			   FROM assignments a
			  WHERE a.module_id = ?
			  ORDER BY a.time_end IS NULL, a.time_end, a.id`,
			[moduleId]
		);
	}

	/** Every student's score in every quiz of a module. */
	static quizResults(moduleId) {
		return db.execute(
			`SELECT r.quiz_id, r.student_id, r.score
			   FROM results r
			   JOIN quizzes q ON q.id = r.quiz_id
			  WHERE q.module_id = ?`,
			[moduleId]
		);
	}

	/** Every grade (or older free-text evaluation) given in the module's assignments. */
	static assignmentResults(moduleId) {
		return db.execute(
			`SELECT ar.assignment_id, ar.student_id, ar.grade, ar.status
			   FROM assignment_results ar
			   JOIN assignments a ON a.id = ar.assignment_id
			  WHERE a.module_id = ?`,
			[moduleId]
		);
	}
}

module.exports = Gradebook;
