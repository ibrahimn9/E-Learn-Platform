const db = require("../config/database");
const { removePublicFile } = require("./files");

/**
 * URLs of the files stored on disk for a record and everything that is
 * deleted with it (ON DELETE CASCADE), so they can be removed afterwards.
 */
const QUERIES = {
  document: ["SELECT file AS url FROM documents WHERE id = ?"],
  chapter: ["SELECT file AS url FROM documents WHERE idChapter = ?"],
  mooc: ["SELECT link AS url FROM moocs WHERE id = ?", "SELECT thumbnail AS url FROM moocs WHERE id = ?"],
  assignment: [
    "SELECT uploadedLink AS url FROM assignments WHERE id = ?",
    "SELECT submitLink AS url FROM submission WHERE assignmentId = ?",
    "SELECT fileUrl AS url FROM file WHERE assignmentId = ?",
  ],
  module: [
    "SELECT d.file AS url FROM documents d JOIN chapters c ON c.id = d.idChapter WHERE c.idModule = ?",
    "SELECT link AS url FROM moocs WHERE idModule = ?",
    "SELECT thumbnail AS url FROM moocs WHERE idModule = ?",
    "SELECT uploadedLink AS url FROM assignments WHERE moduleId = ?",
    "SELECT s.submitLink AS url FROM submission s JOIN assignments a ON a.id = s.assignmentId WHERE a.moduleId = ?",
    "SELECT f.fileUrl AS url FROM file f JOIN assignments a ON a.id = f.assignmentId WHERE a.moduleId = ?",
  ],
};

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
