import http from "./http";

// Reading progress of the signed-in student
const getModuleProgress = (moduleId) => http.get(`/modules/${moduleId}/progress`);

const setDocumentFinished = (documentId, finished) =>
  finished
    ? http.put(`/documents/${documentId}/progress`, null)
    : http.delete(`/documents/${documentId}/progress`);

export default {
  getModuleProgress,
  setDocumentFinished,
};
