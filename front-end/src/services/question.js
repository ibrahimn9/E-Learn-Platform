import http from "./http";

/** body: { quizId, questionText, note, options: [{ text, isCorrect }] } */
const create = ({ quizId, ...body }) => http.post(`/quizzes/${quizId}/questions`, body);

/** The teacher's view: questions with their right answers. */
const getQuestionByQuiz = (quizId) => http.get(`/quizzes/${quizId}/questions`);

const deleteQuestion = (questionId) => http.delete(`/questions/${questionId}`);

/** Starts (or resumes) the student's attempt: questions without answers, seconds left. */
const getQuestionsByQuizStudent = (quizId) => http.post(`/quizzes/${quizId}/attempt`, null);

export default {
  create,
  getQuestionByQuiz,
  deleteQuestion,
  getQuestionsByQuizStudent,
};
