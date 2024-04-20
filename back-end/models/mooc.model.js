const db = require("../config/database");
const { containsPattern } = require("../utils/sqlLike");
const { findPage, teacherModuleCondition } = require("../utils/listQuery");

const SELECT_MOOC = `
  SELECT moocs.id, moocs.title, moocs.description, moocs.link, moocs.thumbnail,
         moocs.status, moocs.duration_seconds AS durationSeconds,
         moocs.module_id, modules.name, modules.semester, editor.full_name
    FROM moocs
    LEFT JOIN modules ON modules.id = moocs.module_id
    LEFT JOIN users editor ON editor.id = modules.editor_id`;
class Mooc {
	// constructor
	constructor(title, description, link, moduleId) {
		this.title = title;
		this.description = description;
		this.link = link;
		this.moduleId = moduleId;
	}
	/** New uploads start "processing" until the background job is done. */
	save(status = "processing") {
		return db.execute(
			"INSERT INTO moocs (title, description, link, module_id, status) VALUES (?, ?, ?, ?, ?)",
			[this.title, this.description, this.link, this.moduleId, status]
		);
	}
	/** `sort` keys of GET /moocs. */
	static SORTABLE = { title: "moocs.title", module: "modules.name", createdAt: "moocs.created_at" };

	static SORT_SPEC = { sortable: Mooc.SORTABLE, defaultSort: "createdAt", defaultOrder: "desc", tieBreaker: "moocs.id" };

	/** MOOCs by title/description, one page at a time; a teacher only sees their modules'. */
	static search({ title, description, moduleId, teacherId }, options) {
		const titlePattern = containsPattern(title);
		const descriptionPattern = containsPattern(description);
		const params = [
			titlePattern, titlePattern,
			descriptionPattern, descriptionPattern,
			moduleId || null, moduleId || null,
		];
		let scope = "";
		if (teacherId) {
			scope = `AND ${teacherModuleCondition("moocs.module_id")}`;
			params.push(teacherId, teacherId);
		}
		return findPage(
			`${SELECT_MOOC}
			  WHERE (moocs.title LIKE ? OR ? IS NULL)
			    AND (moocs.description LIKE ? OR ? IS NULL)
			    AND (moocs.module_id = ? OR ? IS NULL)
			    ${scope}`,
			params,
			options
		);
	}
	/** One video with its module and the module's editor. */
	static findById(id) {
		return db.execute(
			`${SELECT_MOOC} WHERE moocs.id = ?`,
			[id]
		);
	}
	/** Videos of a module, newest first; `onlyReady` hides those still processing. */
	static fetchByModuleId(id, { onlyReady = false } = {}) {
		return db.execute(
			`${SELECT_MOOC}
			  WHERE moocs.module_id = ? ${onlyReady ? "AND moocs.status = 'ready'" : ""}
			  ORDER BY moocs.id DESC`,
			[id]
		);
	}

	/** Changes the title and description given; a missing value keeps the stored one. */
	static updateMooc(title, description, id) {
		description = description || null;
		title = title || null;
		return db.execute(
			"UPDATE moocs SET description = IFNULL(?, description),  title = IFNULL(?, title) WHERE id = ?",
			[description, title, id]
		);
	}

	/** The background job finished: the web-ready file, its thumbnail and duration. */
	static markReady(id, { link, thumbnail, durationSeconds }) {
		return db.execute(
			`UPDATE moocs
			    SET link = ?, thumbnail = ?, duration_seconds = ?, status = 'ready', processing_error = NULL
			  WHERE id = ?`,
			[link, thumbnail, durationSeconds, id]
		);
	}

	/** Videos whose processing has not finished (to resume it). */
	static findProcessing() {
		return db.execute("SELECT id, link FROM moocs WHERE status = 'processing' ORDER BY id");
	}

	/** Marks a video whose processing failed, with the reason cut to 255 characters. */
	static markFailed(id, reason) {
		return db.execute(
			"UPDATE moocs SET status = 'failed', processing_error = ? WHERE id = ?",
			[String(reason).slice(0, 255), id]
		);
	}

	/** Deletes a video record; the caller removes its files. */
	static deleteById(id) {
		return db.execute("DELETE FROM  moocs WHERE id = ?", [id]);
	}
}

module.exports = Mooc;
