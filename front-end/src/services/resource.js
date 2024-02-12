import http from "./http";

const baseUrl = "/resource";

const getResourcesByModule = async (moduleId) => {
  return http.get(`${baseUrl}/module/${moduleId}`);
};

const createResource = async (body) => {
  return http.post(`${baseUrl}`, body);
};

export default {
  getResourcesByModule,
  createResource,
};
