import http from "./http";

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

const submit = (formData, assignmentId) =>
  http.post(`/assignments/${assignmentId}/submissions`, formData, multipart);

// every submission of the signed-in student
const getStudentAssignments = () => http.get("/submissions/mine");

// every submission to an assignment (teacher)
const getSubmissions = (assignmentId) => http.get(`/assignments/${assignmentId}/submissions`);

export default {
  submit,
  getStudentAssignments,
  getSubmissions,
};
