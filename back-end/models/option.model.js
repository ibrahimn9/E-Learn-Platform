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
			`INSERT INTO options (questionId,isCorrect,optionText) VALUES (?,?,?) `,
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
		return conn.execute("DELETE FROM options WHERE questionId = ?", [id]);
	}
	/** Correct option ids of every question of a quiz, in one query. */
	static getRightOptionsOfQuiz(quizId) {
		return db.execute(
			`SELECT o.id, o.questionId FROM options o
			   JOIN questions q ON q.id = o.questionId
			  WHERE q.quizId = ? AND o.isCorrect = true`,
			[quizId]
		);
	}
}

module.exports = Option;
