const db = require("../config/database");

/** What a student finished: documents they marked, videos they watched. */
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

	/** Marks a document as not finished for a student. */
	static unmarkDocument(studentId, documentId) {
		return db.execute(
			"DELETE FROM document_progress WHERE student_id = ? AND document_id = ?",
			[studentId, documentId]
		);
	}

	/** Where the student stopped in each ready video of a module. */
	static videosOfModule(studentId, moduleId) {
		return db.execute(
			`SELECT mp.mooc_id, mp.position_seconds, mp.completed_at
			   FROM mooc_progress mp
			   JOIN moocs m ON m.id = mp.mooc_id
			  WHERE mp.student_id = ? AND m.module_id = ? AND m.status = 'ready'`,
			[studentId, moduleId]
		);
	}

	/**
	 * Saves the position reached in a video. Once completed, a video stays
	 * completed (watching it again from the start does not undo it).
	 */
	static saveVideo(studentId, moocId, positionSeconds, completed) {
		return db.execute(
			`INSERT INTO mooc_progress (student_id, mooc_id, position_seconds, completed_at)
			 VALUES (?, ?, ?, IF(?, CURRENT_TIMESTAMP, NULL))
			 ON DUPLICATE KEY UPDATE
			   position_seconds = VALUES(position_seconds),
			   completed_at = COALESCE(completed_at, VALUES(completed_at))`,
			[studentId, moocId, positionSeconds, completed ? 1 : 0]
		);
	}

	/**
	 * Finished and total items (documents and ready videos) of each module of
	 * a student, for the progress shown on their home page.
	 */
	static summaryOfModules(studentId, moduleIds) {
		if (!moduleIds.length) return Promise.resolve([[]]);
		const placeholders = moduleIds.map(() => "?").join(", ");
		return db.execute(
			`SELECT m.id AS module_id,
			        (SELECT COUNT(*) FROM documents d JOIN chapters c ON c.id = d.chapter_id
			          WHERE c.module_id = m.id) AS documents,
			        (SELECT COUNT(*) FROM document_progress dp
			           JOIN documents d ON d.id = dp.document_id
			           JOIN chapters c ON c.id = d.chapter_id
			          WHERE c.module_id = m.id AND dp.student_id = ?) AS documents_finished,
			        (SELECT COUNT(*) FROM moocs v WHERE v.module_id = m.id AND v.status = 'ready') AS videos,
			        (SELECT COUNT(*) FROM mooc_progress mp JOIN moocs v ON v.id = mp.mooc_id
			          WHERE v.module_id = m.id AND v.status = 'ready'
			            AND mp.student_id = ? AND mp.completed_at IS NOT NULL) AS videos_finished
			   FROM modules m
			  WHERE m.id IN (${placeholders})`,
			[studentId, studentId, ...moduleIds]
		);
	}
}

module.exports = Progress;
