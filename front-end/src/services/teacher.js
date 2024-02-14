import http from "./http";

/** Modules of a teacher, with their chapters and documents. */
const getMyModules = (id) => http.get(`/teachers/${id}/modules`);

const insertChapter = (moduleId, body) => http.post(`/modules/${moduleId}/chapters`, body);

const deleteChapter = (id) => http.delete(`/chapters/${id}`);

/** multipart form: file, title, type, description. */
const insertDocument = (chapterId, body) => http.post(`/chapters/${chapterId}/documents`, body);

const deleteDocument = (documentId) => http.delete(`/documents/${documentId}`);

const getChaptersByModuleId = (moduleId) => http.get(`/modules/${moduleId}/chapters`);

export default {
  getMyModules,
  insertChapter,
  deleteChapter,
  insertDocument,
  deleteDocument,
  getChaptersByModuleId,
};
