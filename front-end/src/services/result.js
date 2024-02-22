import http from "./http";

/** body: { quizId, responses: [{ questionId, userOptions: [optionId] }] } */
const submitResult = ({ quizId, ...body }) => http.post(`/quizzes/${quizId}/results`, body);

// The signed-in student's results in a module
const getUserResults = (moduleId) => http.get(`/modules/${moduleId}/results`);

// Every student's result for a quiz (teacher)
const getPassedStudents = (quizId) => http.get(`/quizzes/${quizId}/results`);

/**
 * The answers given in a quiz next to the right ones: the student's own
 * (after the deadline), or a given student's for the teacher.
 */
const getReview = (quizId, studentId) =>
  http.get(`/quizzes/${quizId}/review`, studentId ? { params: { studentId } } : undefined);

export default {
  submitResult,
  getReview,
  getUserResults,
  getPassedStudents,
};
