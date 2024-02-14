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
			`INSERT INTO questions (note,quizId,questionText) VALUES (?,?,?) `,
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
			"SELECT questionText , note , id FROM questions WHERE quizId = ?",
			[id]
		);
	}
	static getQuestionsIdsAndNote(id) {
		return db.execute("SELECT  id,note FROM questions WHERE quizId = ?", [id]);
	}

	/** Options of several questions in one query, in insertion order. */
	static findOptionsForQuestions(questionIds) {
		if (!questionIds.length) return Promise.resolve([[]]);
		return db.query(
			"SELECT questionId, optionText, id, isCorrect FROM options WHERE questionId IN (?) ORDER BY id",
			[questionIds]
		);
	}

	static updateQuestion(id, note, text, conn = db) {
		note = note || null;
		text = text || null;
		return conn.execute(
			"UPDATE questions SET note = IFNULL(?, note),  questionText = IFNULL(?, questionText)WHERE id = ?",
			[note, text, id]
		);
	}
}

module.exports = Question;
