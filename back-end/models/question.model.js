const db = require("../config/database");
class Question {
	// constructor
	constructor(quizId, questionText, note) {
		this.quizId = quizId;
		this.questionText = questionText;
		this.note = note;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO questions (note,quiz_id,question_text) VALUES (?,?,?) `,
			[this.note, this.quizId, this.questionText]
		);
	}

	static findById(id) {
		return db.execute("SELECT * FROM questions  WHERE id = ?", [id]);
	}

	static deleteById(id) {
		return db.execute("DELETE FROM  questions WHERE id = ?", [id]);
	}
	static findQuestionsByQuiz(id) {
		return db.execute(
			"SELECT question_text , note , id FROM questions WHERE quiz_id = ?",
			[id]
		);
	}
	static getQuestionsIdsAndNote(id) {
		return db.execute("SELECT  id,note FROM questions WHERE quiz_id = ?", [id]);
	}

	/** Options of several questions in one query, in insertion order. */
	static findOptionsForQuestions(questionIds) {
		if (!questionIds.length) return Promise.resolve([[]]);
		return db.query(
			"SELECT question_id, option_text, id, is_correct FROM options WHERE question_id IN (?) ORDER BY id",
			[questionIds]
		);
	}

	static updateQuestion(id, note, text, conn = db) {
		note = note || null;
		text = text || null;
		return conn.execute(
			"UPDATE questions SET note = IFNULL(?, note),  question_text = IFNULL(?, question_text)WHERE id = ?",
			[note, text, id]
		);
	}
}

module.exports = Question;
