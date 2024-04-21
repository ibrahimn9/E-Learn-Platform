const db = require("../config/database");
const { containsPattern } = require("../utils/sqlLike");
const { findPage, teacherModuleCondition } = require("../utils/listQuery");
class Quiz {
	// constructor
	/**
	 * @param {{ shuffleQuestions?: boolean, shuffleOptions?: boolean, reviewAfterDeadline?: boolean }} [settings]
	 */
	constructor(name, teacherId, moduleId, timeEnd, duration, settings = {}) {
		this.name = name;
		this.teacherId = teacherId;
		this.moduleId = moduleId;
		this.timeEnd = timeEnd || null;
		this.duration = duration || null;
		this.shuffleQuestions = Boolean(settings.shuffleQuestions);
		this.shuffleOptions = Boolean(settings.shuffleOptions);
		this.reviewAfterDeadline = settings.reviewAfterDeadline ?? true;
	}
	async save(conn = db) {
		return conn.execute(
			`INSERT INTO quizzes (quiz_name, teacher_id, duration, shuffle_questions, shuffle_options,
			                      review_after_deadline, time_end, module_id)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
			[
				this.name,
				this.teacherId,
				this.duration,
				this.shuffleQuestions ? 1 : 0,
				this.shuffleOptions ? 1 : 0,
				this.reviewAfterDeadline ? 1 : 0,
				this.timeEnd,
				this.moduleId,
			]
		);
	}
	/** `sort` keys of GET /quizzes. */
	static SORTABLE = { name: "q.quiz_name", deadline: "q.time_end", createdAt: "q.created_at" };

	static SORT_SPEC = { sortable: Quiz.SORTABLE, defaultSort: "deadline", defaultOrder: "desc", tieBreaker: "q.id" };

	/** Quizzes by name, one page at a time; a teacher only sees their modules'. */
	static search({ name, moduleId, teacherId }, options) {
		const pattern = containsPattern(name);
		const params = [pattern, pattern, moduleId || null, moduleId || null];
		let scope = "";
		if (teacherId) {
			scope = `AND ${teacherModuleCondition("q.module_id")}`;
			params.push(teacherId, teacherId);
		}
		return findPage(
			`SELECT q.* FROM quizzes q
			  WHERE (q.quiz_name LIKE ? OR ? IS NULL)
			    AND (q.module_id = ? OR ? IS NULL)
			    ${scope}`,
			params,
			options
		);
	}
	/** Quizzes assigned to a student, with their attempt state. */
	static getStudentQuiz(studentId) {
		return db.execute(
			`SELECT q.id, q.quiz_name, q.module_id, q.teacher_id, q.time_begin, q.time_end,
			        q.duration, sq.quiz_taken, sq.started_at, sq.submitted_at,
			        (q.review_after_deadline = 1 AND
			         ((q.time_end IS NOT NULL AND NOW() > q.time_end) OR (q.time_end IS NULL AND sq.quiz_taken = 1))) AS review_available
			   FROM student_quizzes sq
			   JOIN quizzes q ON q.id = sq.quiz_id
			  WHERE sq.student_id = ?
			  ORDER BY q.time_end IS NULL, q.time_end, q.id`,
			[studentId]
		);
	}
	/** One quiz as stored. */
	static findById(id) {
		return db.execute("SELECT * FROM quizzes  WHERE id = ?", [id]);
	}
	/** Changes what is given; null or undefined keeps the current value. */
	static updateQuiz(id, { quizName, duration, endTime, shuffleQuestions, shuffleOptions, reviewAfterDeadline }) {
		const flag = (value) => (value === undefined || value === null ? null : Number(Boolean(value)));
		return db.execute(
			`UPDATE quizzes
			    SET quiz_name = IFNULL(?, quiz_name), time_end = IFNULL(?, time_end), duration = IFNULL(?, duration),
			        shuffle_questions = IFNULL(?, shuffle_questions), shuffle_options = IFNULL(?, shuffle_options),
			        review_after_deadline = IFNULL(?, review_after_deadline)
			  WHERE id = ?`,
			[
				quizName || null,
				endTime || null,
				duration || null,
				flag(shuffleQuestions),
				flag(shuffleOptions),
				flag(reviewAfterDeadline),
				id,
			]
		);
	}
	/** 1 when the quiz's end time is at least `minutes` from now (or unset). */
	static endLeavesTime(id, minutes) {
		return db.execute(
			"SELECT (time_end IS NULL OR time_end >= NOW() + INTERVAL ? MINUTE) AS fits FROM quizzes WHERE id = ?",
			[minutes, id]
		);
	}
	/** The quizzes of a module, newest first. */
	static findByIdModule(id) {
		return db.execute(
			"SELECT * FROM quizzes WHERE module_id = ? ORDER BY time_begin DESC",
			[id]
		);
	}
	/** Quizzes of a module with this student's attempt state. */
	static findByIdModuleForStudent(moduleId, studentId) {
		return db.execute(
			`SELECT q.*, sq.quiz_taken, sq.started_at, sq.submitted_at,
			        (q.review_after_deadline = 1 AND
			         ((q.time_end IS NOT NULL AND NOW() > q.time_end) OR (q.time_end IS NULL AND sq.quiz_taken = 1))) AS review_available
			   FROM quizzes q
			   JOIN student_quizzes sq ON sq.quiz_id = q.id AND sq.student_id = ?
			  WHERE q.module_id = ?
			  ORDER BY q.time_begin DESC`,
			[studentId, moduleId]
		);
	}
	/** The quizzes a teacher created, newest first. */
	static findByIdTeacher(id) {
		return db.execute(
			"SELECT * FROM quizzes WHERE teacher_id = ? ORDER BY time_begin DESC",
			[id]
		);
	}
	/**
	 * Whether a student may review their answers now: the quiz allows it and
	 * its deadline has passed (or, without a deadline, they submitted).
	 * Returns [[row]] with reviewAfterDeadline, deadlinePassed, assigned, quizTaken.
	 */
	static reviewState(quizId, studentId) {
		return db.execute(
			`SELECT q.review_after_deadline, q.time_end,
			        (q.time_end IS NOT NULL AND NOW() > q.time_end) AS deadline_passed,
			        (sq.id IS NOT NULL) AS assigned, COALESCE(sq.quiz_taken, 0) AS quiz_taken
			   FROM quizzes q
			   LEFT JOIN student_quizzes sq ON sq.quiz_id = q.id AND sq.student_id = ?
			  WHERE q.id = ?`,
			[studentId, quizId]
		);
	}
	/** Deletes a quiz with its questions, attempts and results. */
	static deleteById(id) {
		return db.execute("DELETE FROM  quizzes WHERE id = ?", [id]);
	}
	/** The points of a quiz: the sum of its questions' points (null without questions). */
	static getScoreTotal(id) {
		return db.execute(
			"SELECT sum(qu.note) AS score_total FROM quizzes AS q LEFT JOIN questions AS qu ON q.id = qu.quiz_id WHERE q.id = ?",
			[id]
		);
	}
	/** A student's results for the quizzes of one module. */
	static getStudentModuleResults(moduleId, studentId) {
		return db.execute(
			`SELECT s.full_name AS StudentName, r.score, q.quiz_name, q.id AS quiz_id
			   FROM results r
			   JOIN quizzes q ON q.id = r.quiz_id
			   JOIN users s ON s.id = r.student_id
			  WHERE r.student_id = ? AND q.module_id = ?
			  ORDER BY r.score DESC`,
			[studentId, moduleId]
		);
	}
}

module.exports = Quiz;
