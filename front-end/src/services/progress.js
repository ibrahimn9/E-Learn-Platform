import http from "./http";

const baseUrl = "/progress";

const getModuleProgress = (moduleId) =>
  http.get(`${baseUrl}/module/${moduleId}`);

const setDocumentFinished = (documentId, finished) =>
  finished
    ? http.put(`${baseUrl}/documents/${documentId}`, null)
    : http.delete(`${baseUrl}/documents/${documentId}`);

export default { getModuleProgress, setDocumentFinished };
