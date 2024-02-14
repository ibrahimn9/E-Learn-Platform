const db = require("../config/database");

/** Documents a student marked as finished. */
class Progress {
	/** Ids of the finished documents of a module, for one student. */
	static finishedDocumentsOfModule(studentId, moduleId) {
		return db.execute(
			`SELECT dp.documentId, dp.completed_at
			   FROM document_progress dp
			   JOIN documents d ON d.id = dp.documentId
			   JOIN chapters c ON c.id = d.idChapter
			  WHERE dp.studentId = ? AND c.idModule = ?`,
			[studentId, moduleId]
		);
	}

	/** Idempotent: marking twice keeps the first completion time. */
	static markDocument(studentId, documentId) {
		return db.execute(
			"INSERT IGNORE INTO document_progress (studentId, documentId) VALUES (?, ?)",
			[studentId, documentId]
		);
	}

	static unmarkDocument(studentId, documentId) {
		return db.execute(
			"DELETE FROM document_progress WHERE studentId = ? AND documentId = ?",
			[studentId, documentId]
		);
	}
}

module.exports = Progress;
