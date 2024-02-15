const db = require("../config/database");

/** Seconds of tolerance for network delay and the client's auto-submit. */
const GRACE_SECONDS = 30;

class student_quizzes {
	// constructor
	constructor(studentId, quizId) {
		this.studentId = studentId;
		this.quizId = quizId;
	}
	async save(conn = db) {
		return conn.execute(
			`INSERT INTO student_quizzes (student_id,quiz_id) VALUES (?,?) `,
			[this.studentId, this.quizId]
		);
	}

	static findById(id) {
		return db.execute("SELECT * FROM student_quizzes  WHERE id = ?", [id]);
	}

	static deleteById(id) {
		return db.execute("DELETE FROM  student_quizzes WHERE id = ?", [id]);
	}

	/**
	 * The quiz and this student's attempt, with the time rules evaluated by
	 * the database clock (the same clock timeEnd was stored with).
	 * Returns [[row]]; row.attemptId is null when the quiz is not assigned.
	 */
	static findAttempt(quizId, studentId) {
		return db.execute(
			`SELECT q.id, q.duration, q.time_begin, q.time_end,
			        sq.id AS attemptId, sq.quiz_taken, sq.started_at,
			        (NOW() < q.time_begin) AS notOpenYet,
			        (q.time_end IS NOT NULL AND NOW() > q.time_end + INTERVAL ${GRACE_SECONDS} SECOND) AS deadlinePassed,
			        (sq.started_at IS NOT NULL AND q.duration IS NOT NULL AND
			         NOW() > sq.started_at + INTERVAL (q.duration * 60 + ${GRACE_SECONDS}) SECOND) AS timeUp
			   FROM quizzes q
			   LEFT JOIN student_quizzes sq ON sq.quiz_id = q.id AND sq.student_id = ?
			  WHERE q.id = ?`,
			[studentId, quizId]
		);
	}

	/**
	 * Seconds left in a started attempt: the earlier of the end of the
	 * allowed duration and the quiz deadline, by the database clock.
	 * Returns [[{ secondsLeft }]]; secondsLeft is null when nothing limits it.
	 */
	static secondsLeft(quizId, studentId) {
		return db.execute(
			`SELECT TIMESTAMPDIFF(SECOND, NOW(), LEAST(
			          COALESCE(sq.started_at + INTERVAL q.duration MINUTE, q.time_end),
			          COALESCE(q.time_end, sq.started_at + INTERVAL q.duration MINUTE))) AS secondsLeft
			   FROM student_quizzes sq
			   JOIN quizzes q ON q.id = sq.quiz_id
			  WHERE sq.quiz_id = ? AND sq.student_id = ?`,
			[quizId, studentId]
		);
	}

	/** Record the first opening; reopening keeps the original start time. */
	static markStarted(quizId, studentId) {
		return db.execute(
			"UPDATE student_quizzes SET started_at = COALESCE(started_at, NOW()) WHERE quiz_id = ? AND student_id = ?",
			[quizId, studentId]
		);
	}

	/** Mark the quiz as taken; only succeeds once (affectedRows 0 otherwise). */
	static markSubmitted(quizId, studentId, conn = db) {
		return conn.execute(
			"UPDATE student_quizzes SET quiz_taken = true, submitted_at = NOW() WHERE quiz_id = ? AND student_id = ? AND quiz_taken = false",
			[quizId, studentId]
		);
	}
}

module.exports = student_quizzes;
