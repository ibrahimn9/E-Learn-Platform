const db = require("../config/database");

/** Documents a student marked as finished. */
class Progress {
	/** Ids of the finished documents of a module, for one student. */
	static finishedDocumentsOfModule(studentId, moduleId) {
		return db.execute(
			`SELECT dp.document_id, dp.completed_at
			   FROM document_progress dp
			   JOIN documents d ON d.id = dp.document_id
			   JOIN chapters c ON c.id = d.chapter_id
			  WHERE dp.student_id = ? AND c.module_id = ?`,
			[studentId, moduleId]
		);
	}

	/** Idempotent: marking twice keeps the first completion time. */
	static markDocument(studentId, documentId) {
		return db.execute(
			"INSERT IGNORE INTO document_progress (student_id, document_id) VALUES (?, ?)",
			[studentId, documentId]
		);
	}

	static unmarkDocument(studentId, documentId) {
		return db.execute(
			"DELETE FROM document_progress WHERE student_id = ? AND document_id = ?",
			[studentId, documentId]
		);
	}
}

module.exports = Progress;
