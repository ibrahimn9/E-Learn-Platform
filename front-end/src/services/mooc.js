import http from "./http";

const baseUrl = "/moocs";

const getMoocsByModule = async (moduleId) => {
  return http.get(`${baseUrl}/module/${moduleId}`);
};

const deleteMooc = async (id) => {
  return http.delete(`${baseUrl}/${id}`);
};

const insertMooc = async (body) => {
  return http.post(`${baseUrl}/upload`, body);
};

export default {
  getMoocsByModule,
  deleteMooc,
  insertMooc,
};
