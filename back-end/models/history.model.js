const db = require("../config/database");

/** What a student handed in: quiz results and submitted work, with their marks. */
class History {
	/** The quizzes a student took, with their score, the quiz's total and the module. */
	static quizResults(studentId) {
		return db.execute(
			`SELECT q.id, q.quiz_name AS name, q.module_id, m.name AS module_name,
			        r.score, r.created_at AS date,
			        COALESCE((SELECT SUM(qu.note) FROM questions qu WHERE qu.quiz_id = q.id), 0) AS total
			   FROM results r
			   JOIN quizzes q ON q.id = r.quiz_id
			   JOIN modules m ON m.id = q.module_id
			  WHERE r.student_id = ?`,
			[studentId]
		);
	}

	/** The work a student handed in, with the grade and feedback when there is one. */
	static submissions(studentId) {
		return db.execute(
			`SELECT a.id, a.name, a.module_id, m.name AS module_name, s.updated_at AS date,
			        s.submit_link, ar.grade, a.max_grade, ar.feedback, ar.status
			   FROM submissions s
			   JOIN assignments a ON a.id = s.assignment_id
			   JOIN modules m ON m.id = a.module_id
			   LEFT JOIN assignment_results ar
			     ON ar.assignment_id = a.id AND ar.student_id = s.student_id
			  WHERE s.student_id = ?`,
			[studentId]
		);
	}
}

module.exports = History;
