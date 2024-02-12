import http from "./http";

const baseUrl = "/teacher";

const getMyModules = async (id) => {
  return await http.get(`${baseUrl}/${id}`);
};

const insertChapter = async (moduleId, body) => {
  return http.post(`${baseUrl}/chapter/insert-new-chapter/${moduleId}`, body);
};

const deleteChapter = async (id) => {
  return http.delete(`${baseUrl}/chapter/${id}`);
};

const insertDocument = async (chapterId, body) => {
  return http.post(
    `${baseUrl}/document/insert-new-document/${chapterId}`,
    body
  );
};

const deleteDocument = async (documentId) => {
  return http.delete(`${baseUrl}/document/${documentId}`);
}

const getChaptersByModuleId = async (moduleId) => {
  return await http.get(`${baseUrl}/chapter/${moduleId}`);
};



export default {
  getMyModules,
  insertChapter,
  deleteChapter,
  insertDocument,
  deleteDocument,
  getChaptersByModuleId
};
