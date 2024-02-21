import http from "./http";

const getModulesByCohort = (cohortId) => http.get(`/cohorts/${cohortId}/modules`);

const getModulesByStudentId = (studentId) => http.get(`/students/${studentId}/modules`);

/** Quizzes taken and work handed in, newest first. */
const getHistory = (studentId) => http.get(`/students/${studentId}/history`);

export default {
  getModulesByCohort,
  getModulesByStudentId,
  getHistory,
};
