const db = require("../config/database");
class Quiz {
	// constructor
	constructor(name, idTeacher, idModule, timeEnd, duration) {
		this.name = name;
		this.idTeacher = idTeacher;
		this.idModule = idModule;
		this.timeEnd = timeEnd || null;
		this.duration = duration || null;
	}
	async save(conn = db) {
		return conn.execute(
			`INSERT INTO quizzes (quizName,teacherId,duration,timeEnd,moduleId) VALUES (?, ?, ?, ?, ?)`,
			[this.name, this.idTeacher, this.duration, this.timeEnd, this.idModule]
		);
	}
	static fetchAll(name) {
		name = name ? `%${name}%` : null;
		return db.execute(
			"SELECT * FROM quizzes WHERE quizName LIKE ? OR ? IS NULL",
			[name, name]
		);
	}
	/** Quizzes assigned to a student, with their attempt state. */
	static getStudentQuiz(studentId) {
		return db.execute(
			`SELECT q.id, q.quizName, q.moduleId, q.teacherId, q.timeBegin, q.timeEnd,
			        q.duration, sq.quizTaken, sq.startedAt, sq.submittedAt
			   FROM student_quizzes sq
			   JOIN quizzes q ON q.id = sq.quizId
			  WHERE sq.studentId = ?
			  ORDER BY q.timeEnd IS NULL, q.timeEnd, q.id`,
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
			"UPDATE quizzes SET quizName = IFNULL(?, quizName),  timeEnd = IFNULL(?, timeEnd),duration = IFNULL(?, duration) WHERE id = ?",
			[quizName, endTime, duration, id]
		);
	}
	/** 1 when the quiz's end time is at least `minutes` from now (or unset). */
	static endLeavesTime(id, minutes) {
		return db.execute(
			"SELECT (timeEnd IS NULL OR timeEnd >= NOW() + INTERVAL ? MINUTE) AS fits FROM quizzes WHERE id = ?",
			[minutes, id]
		);
	}
	static findByIdModule(id) {
		return db.execute(
			"SELECT * FROM quizzes WHERE moduleId = ? ORDER BY timeBegin DESC",
			[id]
		);
	}
	/** Quizzes of a module with this student's attempt state. */
	static findByIdModuleForStudent(moduleId, studentId) {
		return db.execute(
			`SELECT q.*, sq.quizTaken, sq.startedAt, sq.submittedAt
			   FROM quizzes q
			   JOIN student_quizzes sq ON sq.quizId = q.id AND sq.studentId = ?
			  WHERE q.moduleId = ?
			  ORDER BY q.timeBegin DESC`,
			[studentId, moduleId]
		);
	}
	static findByIdTeacher(id) {
		return db.execute(
			"SELECT * FROM quizzes WHERE teacherId = ? ORDER BY timeBegin DESC",
			[id]
		);
	}
	static deleteById(id) {
		return db.execute("DELETE FROM  quizzes WHERE id = ?", [id]);
	}
	static getScoreTotal(id) {
		return db.execute(
			"SELECT sum(qu.note) AS score_total FROM quizzes AS q LEFT JOIN questions AS qu ON q.id = qu.quizId WHERE q.id = ?",
			[id]
		);
	}
	/** Every submitted result of a quiz, best first (teacher view). */
	static getQuizResults(quizId) {
		return db.execute(
			`SELECT s.id AS studentId, s.fullName AS StudentName, s.email, r.score,
			        q.quizName, m.name, t.fullName AS TeacherName
			   FROM results r
			   JOIN quizzes q ON q.id = r.quizId
			   JOIN students s ON s.id = r.studentId
			   LEFT JOIN modules m ON m.id = q.moduleId
			   LEFT JOIN teachers t ON t.id = q.teacherId
			  WHERE q.id = ?
			  ORDER BY r.score DESC, s.fullName`,
			[quizId]
		);
	}
	/** A student's results for the quizzes of one module. */
	static getStudentModuleResults(moduleId, studentId) {
		return db.execute(
			`SELECT s.fullName AS StudentName, r.score, q.quizName, q.id AS QuizId
			   FROM results r
			   JOIN quizzes q ON q.id = r.quizId
			   JOIN students s ON s.id = r.studentId
			  WHERE r.studentId = ? AND q.moduleId = ?
			  ORDER BY r.score DESC`,
			[studentId, moduleId]
		);
	}
}

module.exports = Quiz;
