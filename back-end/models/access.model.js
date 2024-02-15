const db = require("../config/database");

/** SQL that finds the module an entity belongs to, by entity type. */
const MODULE_OF = {
	chapter: "SELECT module_id FROM chapters WHERE id = ?",
	document:
		"SELECT c.module_id FROM documents d JOIN chapters c ON c.id = d.chapter_id WHERE d.id = ?",
	quiz: "SELECT module_id FROM quizzes WHERE id = ?",
	question:
		"SELECT q.module_id FROM questions qu JOIN quizzes q ON q.id = qu.quiz_id WHERE qu.id = ?",
	assignment: "SELECT module_id FROM assignments WHERE id = ?",
	mooc: "SELECT module_id FROM moocs WHERE id = ?",
	resource: "SELECT module_id FROM resources WHERE id = ?",
	file: "SELECT a.module_id FROM files f JOIN assignments a ON a.id = f.assignment_id WHERE f.id = ?",
};

/** Lookups behind the access rules (services/accessService.js). */
class Access {
	static ENTITIES = Object.keys(MODULE_OF);

	/** @returns {Promise<number|undefined>} */
	static async moduleIdOf(entity, id) {
		const [[row]] = await db.execute(MODULE_OF[entity], [id]);
		return row ? row.moduleId : undefined;
	}

	/**
	 * The module of the record that references an uploaded file URL (a
	 * document, MOOC, assignment or submission), plus the author of a
	 * submission as ownerId.
	 */
	static async fileOwner(url) {
		const lookups = [
			`SELECT c.module_id FROM documents d
			   JOIN chapters c ON c.id = d.chapter_id WHERE d.file = ? LIMIT 1`,
			"SELECT module_id FROM moocs WHERE link = ? LIMIT 1",
			"SELECT module_id FROM assignments WHERE uploaded_link = ? LIMIT 1",
			`SELECT a.module_id, s.student_id AS owner_id FROM submissions s
			   JOIN assignments a ON a.id = s.assignment_id WHERE s.submit_link = ? LIMIT 1`,
		];
		for (const sql of lookups) {
			const [[row]] = await db.execute(sql, [url]);
			if (row) return row;
		}
		return undefined;
	}

	/** The teacher edits or teaches the module. */
	static async teacherHasModule(teacherId, moduleId) {
		const [rows] = await db.execute(
			`SELECT 1 FROM modules m
			 LEFT JOIN module_teachers mta
			   ON mta.module_id = m.id AND mta.teacher_id = ?
			 WHERE m.id = ? AND (m.editor_id = ? OR mta.teacher_id IS NOT NULL)
			 LIMIT 1`,
			[teacherId, moduleId, teacherId]
		);
		return rows.length > 0;
	}

	/** The module is taught to the student's cohort. */
	static async studentHasModule(studentId, moduleId) {
		const [rows] = await db.execute(
			`SELECT 1 FROM module_cohorts mca
			 JOIN student_profiles sp ON sp.cohort_id = mca.cohort_id
			 WHERE sp.user_id = ? AND mca.module_id = ?
			 LIMIT 1`,
			[studentId, moduleId]
		);
		return rows.length > 0;
	}
}

module.exports = Access;
