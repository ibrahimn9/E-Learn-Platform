const db = require("../config/database");
class File {
	// constructor
	constructor(studentId, assignmentId, fileName, fileUrl, fileType) {
		this.studentId = studentId || null;
		this.assignmentId = assignmentId;
		this.fileName = fileName;
		this.fileUrl = fileUrl;
		this.fileType = fileType;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO files (file_type, assignment_id, file_name, file_url, student_id) VALUES (?, ?, ?, ?, ?)`,
			[
				this.fileType,
				this.assignmentId,
				this.fileName,
				this.fileUrl,
				this.studentId ? this.studentId : null, // Use null if studentId is not provided
			]
		);
	}

	static findById(id) {
		return db.execute("SELECT * FROM files  WHERE id = ?", [id]);
	}

	/** Remove the file records of a student's submission (before replacing it). */
	static deleteSubmissionFiles(assignmentId, studentId, conn = db) {
		return conn.execute(
			"DELETE FROM files WHERE file_type = 'submission' AND assignment_id = ? AND student_id = ?",
			[assignmentId, studentId]
		);
	}
	static deleteById(id) {
		return db.execute("DELETE FROM  files WHERE id = ?", [id]);
	}
}

module.exports = File;