import http from "./http";

const baseUrl = "/modules";

const getAll = async () => {
  const { data } = await http.get(`${baseUrl}`);
  return data;
};

const createModule = async (body) => {
  return await http.post(`${baseUrl}`, body);
};

const deleteModule = async (id) => {
  return await http.delete(`${baseUrl}/${id}`);
};

const editModule = async (id, body) => {
  return await http.put(`${baseUrl}/${id}`, body);
};

const getModuleById = async (moduleId) => {
  return http.get(`${baseUrl}/${moduleId}`);
};

export default {
  getAll,
  createModule,
  deleteModule,
  editModule,
  getModuleById,
};
