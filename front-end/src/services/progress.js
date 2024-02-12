import axios from "axios";

const baseUrl = "http://localhost:3000/api/v1/progress";

const getModuleProgress = (moduleId) =>
  axios.get(`${baseUrl}/module/${moduleId}`, { withCredentials: true });

const setDocumentFinished = (documentId, finished) =>
  finished
    ? axios.put(`${baseUrl}/documents/${documentId}`, null, { withCredentials: true })
    : axios.delete(`${baseUrl}/documents/${documentId}`, { withCredentials: true });

export default { getModuleProgress, setDocumentFinished };
