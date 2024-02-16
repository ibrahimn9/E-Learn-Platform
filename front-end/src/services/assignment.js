import http from "./http";

const baseUrl = "/assignments";
const multipart = { headers: { "Content-Type": "multipart/form-data" } };

/** Assignments of a module (a teacher only gets their own). */
const getAll = (teacherId, moduleId) => http.get(baseUrl, { params: { teacherId, moduleId } });

const create = (formData) => http.post(baseUrl, formData, multipart);

const remove = (assignmentId) => http.delete(`${baseUrl}/${assignmentId}`);

// every assignment of the signed-in student, across modules
const getMyAssignments = () => http.get(`${baseUrl}/mine`);

const getStudentAssignments = (moduleId) => http.get(`/modules/${moduleId}/assignments`);

const submit = (formData, assignmentId) =>
  http.post(`${baseUrl}/${assignmentId}/submissions`, formData, multipart);

const evaluateSubmission = (assignmentId, body) =>
  http.post(`${baseUrl}/${assignmentId}/evaluations`, body);

export default {
  getAll,
  create,
  remove,
  getMyAssignments,
  getStudentAssignments,
  submit,
  evaluateSubmission,
};
