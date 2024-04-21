const db = require("../config/database");

/** The answers a student gave in a quiz, one row per question. */
class QuizAnswer {
	/**
	 * @param {number} quizId
	 * @param {number} studentId
	 * @param {{ questionId: number, optionIds: number[]|null, answerText: string|null, isCorrect: boolean, points: number }[]} answers
	 */
	static saveAll(quizId, studentId, answers, conn = db) {
		if (answers.length === 0) return Promise.resolve([{ affectedRows: 0 }]);
		return conn.query(
			"INSERT INTO quiz_answers (quiz_id, student_id, question_id, option_ids, answer_text, is_correct, points) VALUES ?",
			[
				answers.map((a) => [
					quizId,
					studentId,
					a.questionId,
					a.optionIds ? JSON.stringify(a.optionIds) : null,
					a.answerText,
					a.isCorrect ? 1 : 0,
					a.points,
				]),
			]
		);
	}

	/** The answers a student gave in a quiz, with whether each was right and its points. */
	static ofStudent(quizId, studentId) {
		return db.execute(
			"SELECT question_id, option_ids, answer_text, is_correct, points FROM quiz_answers WHERE quiz_id = ? AND student_id = ?",
			[quizId, studentId]
		);
	}
}

module.exports = QuizAnswer;
