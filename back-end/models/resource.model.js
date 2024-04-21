const db = require("../config/database");
const { containsPattern } = require("../utils/sqlLike");

// One table (resources) and one column for the URL (link) everywhere
const SELECT_RESOURCE = `
  SELECT r.id, r.type, r.description, r.link, r.module_id,
         modules.name, modules.semester, editor.full_name
    FROM resources r
    LEFT JOIN modules ON modules.id = r.module_id
    LEFT JOIN users editor ON editor.id = modules.editor_id`;
class Resource {
  // constructor
  constructor(description, type, link, moduleId ) {
    this.description = description;
    this.type = type;
    this.link = link;
    this.moduleId = moduleId;
  }
  save() {
    return db.execute(
      `INSERT INTO resources (description,type,link,  module_id) VALUES (?,?,?,?) `,
      [this.description, this.type, this.link, this.moduleId]
    );
  }
  /**
   * Resources, newest first, filtered by type and by text in the description (a missing filter
   * matches all).
   */
  static fetchAll(description, type) {
    description = containsPattern(description);
    type = type || null;
    return db.execute(
      `${SELECT_RESOURCE}
        WHERE (r.type = ? OR ? IS NULL) AND (r.description LIKE ? OR ? IS NULL)
        ORDER BY r.id DESC`,
      [type, type, description, description]
    );
  }
  /** One resource with its module. */
  static findById(id) {
    return db.execute(`${SELECT_RESOURCE} WHERE r.id = ?`, [id]);
  }
  /** Changes the description and link given; a missing value keeps the stored one. */
  static updateResource(description, link, id) {
    description = description || null;
    link = link || null;
    return db.execute(
      "UPDATE resources SET description = IFNULL(?, description), link = IFNULL(?, link) WHERE id = ?",
      [description, link, id]
    );
  }
  /** Deletes a resource. */
  static deleteById(id) {
    return db.execute("DELETE FROM resources WHERE id = ?", [id]);
  }
  /** The resources of a module, newest first. */
  static findByModuleId(id) {
    return db.execute(`${SELECT_RESOURCE} WHERE r.module_id = ? ORDER BY r.id DESC`, [id]);
  }
}

module.exports = Resource;
