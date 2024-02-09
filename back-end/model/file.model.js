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
			`INSERT INTO file (fileType, assignmentId, fileName, fileUrl, studentId) VALUES (?, ?, ?, ?, ?)`,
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
		return db.execute("SELECT * FROM file  WHERE id = ?", [id]);
	}

	/** Remove the file records of a student's submission (before replacing it). */
	static deleteSubmissionFiles(assignmentId, studentId, conn = db) {
		return conn.execute(
			"DELETE FROM file WHERE fileType = 'submission' AND assignmentId = ? AND studentId = ?",
			[assignmentId, studentId]
		);
	}
	static deleteById(id) {
		return db.execute("DELETE FROM  file WHERE id = ?", [id]);
	}
}

module.exports = File;