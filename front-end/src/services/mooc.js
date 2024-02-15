import http from "./http";

const baseUrl = "/moocs";

const getMoocsByModule = (moduleId) => http.get(`/modules/${moduleId}/moocs`);

const deleteMooc = (id) => http.delete(`${baseUrl}/${id}`);

/** multipart form: mooc (the video), videoTitle, videoDescription, moduleId. */
const insertMooc = (body) => http.post(baseUrl, body);

export default {
  getMoocsByModule,
  deleteMooc,
  insertMooc,
};
