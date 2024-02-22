const db = require("../config/database");
class Option {
	// constructor
	constructor(questionId, isCorrect, optionText) {
		this.questionId = questionId;
		this.isCorrect = isCorrect;
		this.optionText = optionText;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO options (question_id,is_correct,option_text) VALUES (?,?,?) `,
			[this.questionId, this.isCorrect, this.optionText]
		);
	}

	static findById(id) {
		return db.execute("SELECT * FROM options  WHERE id = ?", [id]);
	}

	static deleteById(id) {
		return db.execute("DELETE FROM  options WHERE id = ?", [id]);
	}
	static deleteByQuestionId(id, conn = db) {
		return conn.execute("DELETE FROM options WHERE question_id = ?", [id]);
	}
	/** Correct options of every question of a quiz (ids, and texts for short answers), in one query. */
	static getRightOptionsOfQuiz(quizId) {
		return db.execute(
			`SELECT o.id, o.question_id, o.option_text FROM options o
			   JOIN questions q ON q.id = o.question_id
			  WHERE q.quiz_id = ? AND o.is_correct = true`,
			[quizId]
		);
	}
}

module.exports = Option;
