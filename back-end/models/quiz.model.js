const db = require("../config/database");
const { containsPattern } = require("../utils/sqlLike");
const { findPage, teacherModuleCondition } = require("../utils/listQuery");
class Quiz {
	// constructor
	constructor(name, teacherId, moduleId, timeEnd, duration) {
		this.name = name;
		this.teacherId = teacherId;
		this.moduleId = moduleId;
		this.timeEnd = timeEnd || null;
		this.duration = duration || null;
	}
	async save(conn = db) {
		return conn.execute(
			`INSERT INTO quizzes (quiz_name,teacher_id,duration,time_end,module_id) VALUES (?, ?, ?, ?, ?)`,
			[this.name, this.teacherId, this.duration, this.timeEnd, this.moduleId]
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
			        q.duration, sq.quiz_taken, sq.started_at, sq.submitted_at
			   FROM student_quizzes sq
			   JOIN quizzes q ON q.id = sq.quiz_id
			  WHERE sq.student_id = ?
			  ORDER BY q.time_end IS NULL, q.time_end, q.id`,
			[studentId]
		);
	}
	static findById(id) {
		return db.execute("SELECT * FROM quizzes  WHERE id = ?", [id]);
	}
	static updateQuiz(id, quizName, duration, endTime) {
		quizName = quizName || null;
		endTime = endTime || null;
		duration = duration || null;
		return db.execute(
			"UPDATE quizzes SET quiz_name = IFNULL(?, quiz_name),  time_end = IFNULL(?, time_end),duration = IFNULL(?, duration) WHERE id = ?",
			[quizName, endTime, duration, id]
		);
	}
	/** 1 when the quiz's end time is at least `minutes` from now (or unset). */
	static endLeavesTime(id, minutes) {
		return db.execute(
			"SELECT (time_end IS NULL OR time_end >= NOW() + INTERVAL ? MINUTE) AS fits FROM quizzes WHERE id = ?",
			[minutes, id]
		);
	}
	static findByIdModule(id) {
		return db.execute(
			"SELECT * FROM quizzes WHERE module_id = ? ORDER BY time_begin DESC",
			[id]
		);
	}
	/** Quizzes of a module with this student's attempt state. */
	static findByIdModuleForStudent(moduleId, studentId) {
		return db.execute(
			`SELECT q.*, sq.quiz_taken, sq.started_at, sq.submitted_at
			   FROM quizzes q
			   JOIN student_quizzes sq ON sq.quiz_id = q.id AND sq.student_id = ?
			  WHERE q.module_id = ?
			  ORDER BY q.time_begin DESC`,
			[studentId, moduleId]
		);
	}
	static findByIdTeacher(id) {
		return db.execute(
			"SELECT * FROM quizzes WHERE teacher_id = ? ORDER BY time_begin DESC",
			[id]
		);
	}
	static deleteById(id) {
		return db.execute("DELETE FROM  quizzes WHERE id = ?", [id]);
	}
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
			   JOIN students s ON s.id = r.student_id
			  WHERE r.student_id = ? AND q.module_id = ?
			  ORDER BY r.score DESC`,
			[studentId, moduleId]
		);
	}
}

module.exports = Quiz;
