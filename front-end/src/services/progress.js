import http from "./http";

// Learning progress of the signed-in student

/** { documents: ids, videos: [{ moocId, position, completed }], summary } */
const getModuleProgress = (moduleId) => http.get(`/modules/${moduleId}/progress`);

const setDocumentFinished = (documentId, finished) =>
  finished
    ? http.put(`/documents/${documentId}/progress`, null)
    : http.delete(`/documents/${documentId}/progress`);

/** Where the student is in a video, in seconds; `completed` when it ended. */
const saveVideoProgress = (moocId, { position, completed = false }) =>
  http.put(`/moocs/${moocId}/progress`, { position, completed });

export default {
  getModuleProgress,
  setDocumentFinished,
  saveVideoProgress,
};
