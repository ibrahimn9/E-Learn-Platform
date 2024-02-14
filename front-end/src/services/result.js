import http from "./http";

/** body: { quizId, responses: [{ questionId, userOptions: [optionId] }] } */
const submitResult = ({ quizId, ...body }) => http.post(`/quizzes/${quizId}/results`, body);

// The signed-in student's results in a module
const getUserResults = (moduleId) => http.get(`/modules/${moduleId}/results`);

// Every student's result for a quiz (teacher)
const getPassedStudents = (quizId) => http.get(`/quizzes/${quizId}/results`);

export default {
  submitResult,
  getUserResults,
  getPassedStudents,
};
