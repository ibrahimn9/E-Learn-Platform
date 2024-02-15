const db = require("../config/database");
const { containsPattern } = require("../utils/sqlLike");

// One table (resources) and one column for the URL (link) everywhere
const SELECT_RESOURCE = `
  SELECT r.id, r.type, r.description, r.link, r.module_id,
         modules.name, modules.semester, teachers.full_name
    FROM resources r
    LEFT JOIN modules ON modules.id = r.module_id
    LEFT JOIN teachers ON teachers.id = modules.editor_id`;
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
  static findById(id) {
    return db.execute(`${SELECT_RESOURCE} WHERE r.id = ?`, [id]);
  }
  static updateResource(description, link, id) {
    description = description || null;
    link = link || null;
    return db.execute(
      "UPDATE resources SET description = IFNULL(?, description), link = IFNULL(?, link) WHERE id = ?",
      [description, link, id]
    );
  }
  static deleteById(id) {
    return db.execute("DELETE FROM resources WHERE id = ?", [id]);
  }
  static findByModuleId(id) {
    return db.execute(`${SELECT_RESOURCE} WHERE r.module_id = ? ORDER BY r.id DESC`, [id]);
  }
}

module.exports = Resource;
