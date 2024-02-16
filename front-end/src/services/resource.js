import http from "./http";

const getResourcesByModule = (moduleId) => http.get(`/modules/${moduleId}/resources`);

/** body: { type, link (http/https), description, moduleId } */
const createResource = (body) => http.post("/resources", body);

const deleteResource = (resourceId) => http.delete(`/resources/${resourceId}`);

export default {
  getResourcesByModule,
  createResource,
  deleteResource,
};
