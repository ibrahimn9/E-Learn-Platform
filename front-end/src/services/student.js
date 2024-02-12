import http from "./http";

const baseUrl = "/student";

const getModulesByCohort = async (cohortId) => {
  return await http.get(`${baseUrl}/${cohortId}`);
};

const getModulesByStudentId = async (studentId) => {
  return http.get(`${baseUrl}/modules/${studentId}`);
};

export default {
  getModulesByCohort,
  getModulesByStudentId
};
