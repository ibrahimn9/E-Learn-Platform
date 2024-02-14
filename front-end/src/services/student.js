import http from "./http";

const getModulesByCohort = (cohortId) => http.get(`/cohorts/${cohortId}/modules`);

const getModulesByStudentId = (studentId) => http.get(`/students/${studentId}/modules`);

export default {
  getModulesByCohort,
  getModulesByStudentId,
};
