import http from "./http";

const baseUrl = "/quizzes";

const getQuizByModule = (moduleId) => http.get(`/modules/${moduleId}/quizzes`);

/** body: { quizName, moduleId, duration, endTime, shuffleQuestions, shuffleOptions, reviewAfterDeadline } */
const createQuiz = (body) => http.post(baseUrl, body);

const getQuestionsByQuiz = (quizId) => http.get(`${baseUrl}/${quizId}/questions`);

export default {
  getQuizByModule,
  createQuiz,
  getQuestionsByQuiz,
};
