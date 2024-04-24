const db = require("../config/database");
const { removePublicFile } = require("./files");

/**
 * URLs of the files stored on disk for a record and everything that is
 * deleted with it (ON DELETE CASCADE), so they can be removed afterwards.
 */
const QUERIES = {
  document: ["SELECT file AS url FROM documents WHERE id = ?"],
  chapter: ["SELECT file AS url FROM documents WHERE chapter_id = ?"],
  mooc: ["SELECT link AS url FROM moocs WHERE id = ?", "SELECT thumbnail AS url FROM moocs WHERE id = ?"],
  assignment: [
    "SELECT uploaded_link AS url FROM assignments WHERE id = ?",
    "SELECT submit_link AS url FROM submissions WHERE assignment_id = ?",
    "SELECT file_url AS url FROM files WHERE assignment_id = ?",
  ],
  module: [
    "SELECT d.file AS url FROM documents d JOIN chapters c ON c.id = d.chapter_id WHERE c.module_id = ?",
    "SELECT link AS url FROM moocs WHERE module_id = ?",
    "SELECT thumbnail AS url FROM moocs WHERE module_id = ?",
    "SELECT uploaded_link AS url FROM assignments WHERE module_id = ?",
    "SELECT s.submit_link AS url FROM submissions s JOIN assignments a ON a.id = s.assignment_id WHERE a.module_id = ?",
    "SELECT f.file_url AS url FROM files f JOIN assignments a ON a.id = f.assignment_id WHERE a.module_id = ?",
  ],
};

/**
 * The distinct file URLs of a record of this kind (document, chapter, mooc, assignment or module)
 * and of the rows deleted with it.
 */
const storedFilesOf = async (kind, id) => {
  const urls = new Set();
  for (const sql of QUERIES[kind]) {
    const [rows] = await db.execute(sql, [id]);
    rows.forEach((row) => row.url && urls.add(row.url));
  }
  return [...urls];
};

/**
 * Delete a record with `remove()` and then its files from disk.
 * Files are only removed once the database delete succeeded.
 */
const deleteWithFiles = async (kind, id, remove) => {
  const urls = await storedFilesOf(kind, id);
  const result = await remove();
  urls.forEach(removePublicFile);
  return result;
};

module.exports = { storedFilesOf, deleteWithFiles };
