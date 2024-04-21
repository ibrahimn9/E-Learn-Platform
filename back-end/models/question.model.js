const db = require("../config/database");
class Question {
	// constructor
	constructor(quizId, questionText, note, type = "multiple") {
		this.quizId = quizId;
		this.questionText = questionText;
		this.note = note;
		this.type = type;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO questions (note, quiz_id, type, question_text) VALUES (?, ?, ?, ?)`,
			[this.note, this.quizId, this.type, this.questionText]
		);
	}

	/** One question as stored. */
	static findById(id) {
		return db.execute("SELECT * FROM questions  WHERE id = ?", [id]);
	}

	/** Deletes a question with its options and the answers given to it. */
	static deleteById(id) {
		return db.execute("DELETE FROM  questions WHERE id = ?", [id]);
	}
	/** The questions of a quiz in the order they were added. */
	static findQuestionsByQuiz(id) {
		return db.execute(
			"SELECT question_text, note, type, id FROM questions WHERE quiz_id = ? ORDER BY id",
			[id]
		);
	}
	/** The id, points and kind of each question of a quiz: what scoring needs. */
	static getQuestionsIdsAndNote(id) {
		return db.execute("SELECT id, note, type FROM questions WHERE quiz_id = ? ORDER BY id", [id]);
	}

	/**
	 * The question bank of a module: every question of its quizzes, with the
	 * quiz it comes from, optionally only those whose text contains `pattern`.
	 */
	static bankOfModule(moduleId, pattern, limit) {
		return db.query(
			`SELECT qu.id, qu.type, qu.question_text, qu.note, q.id AS quiz_id, q.quiz_name
			   FROM questions qu
			   JOIN quizzes q ON q.id = qu.quiz_id
			  WHERE q.module_id = ? AND (qu.question_text LIKE ? OR ? IS NULL)
			  ORDER BY q.created_at DESC, qu.id
			  LIMIT ?`,
			[moduleId, pattern, pattern, limit]
		);
	}

	/** Questions by id with the module of their quiz, to copy them. */
	static findWithModule(questionIds) {
		if (!questionIds.length) return Promise.resolve([[]]);
		return db.query(
			`SELECT qu.id, qu.type, qu.question_text, qu.note, q.module_id
			   FROM questions qu
			   JOIN quizzes q ON q.id = qu.quiz_id
			  WHERE qu.id IN (?)
			  ORDER BY qu.id`,
			[questionIds]
		);
	}

	/** Options of several questions in one query, in insertion order. */
	static findOptionsForQuestions(questionIds) {
		if (!questionIds.length) return Promise.resolve([[]]);
		return db.query(
			"SELECT question_id, option_text, id, is_correct FROM options WHERE question_id IN (?) ORDER BY id",
			[questionIds]
		);
	}

	/** Changes what is given; null keeps the current value. */
	static updateQuestion(id, { note = null, text = null, type = null }, conn = db) {
		return conn.execute(
			`UPDATE questions
			    SET note = IFNULL(?, note), question_text = IFNULL(?, question_text), type = IFNULL(?, type)
			  WHERE id = ?`,
			[note || null, text || null, type, id]
		);
	}
}

module.exports = Question;
