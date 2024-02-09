const db = require("../config/database");
const { containsPattern } = require("../utils/sqlLike");

// One table (resources) and one column for the URL (link) everywhere
const SELECT_RESOURCE = `
  SELECT r.id, r.type, r.description, r.link, r.idModule,
         modules.name, modules.semester, teachers.fullName
    FROM resources r
    LEFT JOIN modules ON modules.id = r.idModule
    LEFT JOIN teachers ON teachers.id = modules.idEditor`;
class Resource {
  // constructor
  constructor(description, type, link, idModule ) {
    this.description = description;
    this.type = type;
    this.link = link;
    this.idModule = idModule;
  }
  save() {
    return db.execute(
      `INSERT INTO resources (description,type,link,  idModule) VALUES (?,?,?,?) `,
      [this.description, this.type, this.link, this.idModule]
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
    return db.execute(`${SELECT_RESOURCE} WHERE r.idModule = ? ORDER BY r.id DESC`, [id]);
  }
}

module.exports = Resource;
