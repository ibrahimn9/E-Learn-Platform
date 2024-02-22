import http from "./http";

/** body: { quizId, questionText, note, type, options: [{ text, isCorrect }] } */
const create = ({ quizId, ...body }) => http.post(`/quizzes/${quizId}/questions`, body);

/** The teacher's view: questions with their right answers. */
const getQuestionByQuiz = (quizId) => http.get(`/quizzes/${quizId}/questions`);

const deleteQuestion = (questionId) => http.delete(`/questions/${questionId}`);

/** Starts (or resumes) the student's attempt: questions without answers, seconds left. */
const getQuestionsByQuizStudent = (quizId) => http.post(`/quizzes/${quizId}/attempt`, null);

/** The questions of all the module's quizzes, with their answers, to reuse. */
const getBank = (moduleId, search) =>
  http.get(`/modules/${moduleId}/questions`, search ? { params: { search } } : undefined);

/** Copies questions of the bank into a quiz. */
const importQuestions = (quizId, questionIds) =>
  http.post(`/quizzes/${quizId}/questions/import`, { questionIds });

export default {
  create,
  getBank,
  importQuestions,
  getQuestionByQuiz,
  deleteQuestion,
  getQuestionsByQuizStudent,
};
