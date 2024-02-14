const asyncHandler = require("express-async-handler");
const groupBy = require("../utils/groupBy");
const ApiError = require("../utils/ApiError.js");
const Quiz = require("../models/quiz.model.js");
const Question = require("../models/question.model.js");
const Option = require("../models/option.model.js");
const withTransaction = require("../utils/transaction");
const StudentQuiz = require("../models/studentQuiz.model.js");
const { assertQuizAttemptAllowed } = require("../utils/quizRules");
// Insert one question and its options using the given transaction connection
const saveQuestionWithOptions = async (conn, quizId, text, note, options = []) => {
  const [{ insertId: questionId }] = await new Question(quizId, text, note).save(conn);
  for (const item of options) {
    await new Option(questionId, item.isCorrect, item.text).save(conn);
  }
};

const addSingleQuestion = asyncHandler(async (req, res, next) => {
  const { questionText, note, options } = req.body;
  const { quizId } = req.params;
  // 1-check if the quizId Is valid
  const [[data]] = await Quiz.findById(quizId);
  if (!data) {
    return next(new ApiError(`There is no Quiz For this Id `, 404));
  }
  // 2- save the question and its options together
  await withTransaction((conn) =>
    saveQuestionWithOptions(conn, quizId, questionText, note, options)
  );
  res.status(201).json({ message: "Question added successfully" });
});

const addMultipleQuestion = asyncHandler(async (req, res, next) => {
  const { questions, options } = req.body;
  const { quizId } = req.params;
  const [[data]] = await Quiz.findById(quizId);
  if (!data) {
    return next(new ApiError(`There is no Quiz For this Id `, 404));
  }
  // 2- all questions and their options are saved, or none of them
  await withTransaction(async (conn) => {
    for (const [index, question] of questions.entries()) {
      await saveQuestionWithOptions(
        conn,
        quizId,
        question.text,
        question.note,
        (options && options[index]) || []
      );
    }
  });
  res.status(201).json({ message: "Questions added successfully" });
});
const updateQuestion = asyncHandler(async (req, res, next) => {
  const { note, questionText, options } = req.body || {};
  const { questionId } = req.params;
  const [[result]] = await Question.findById(questionId);
  if (!result) {
    return next(new ApiError(`There is no Question for this `, 404));
  }
  await withTransaction(async (conn) => {
    if (options) {
      // replace all the options of this question
      await Option.deleteByQuestionId(questionId, conn);
      for (const item of options) {
        await new Option(questionId, item.isCorrect, item.text).save(conn);
      }
    }
    await Question.updateQuestion(questionId, note, questionText, conn);
  });
  res.status(200).json({ message: "Question updated successfully" });
});
const deleteQuestion = asyncHandler(async (req, res, next) => {
  const [[document]] = await Question.findById(req.params.questionId);
  if (!document) {
    return next(
      new ApiError(`No Question for this id ${req.params.questionId}`, 404)
    );
  }
  // The options go with it (ON DELETE CASCADE)
  await Question.deleteById(req.params.questionId);
  res.status(204).send();
});
/** Options of the given questions, one query, keyed by question id. */
const optionsOf = async (questions) => {
  const [rows] = await Question.findOptionsForQuestions(questions.map((q) => q.id));
  const byQuestion = groupBy(rows, "questionId");
  for (const options of byQuestion.values()) {
    for (const option of options) delete option.questionId;
  }
  return byQuestion;
};

const getQuestionsQuiz = asyncHandler(async (req, res, next) => {
  const quiz = req.params.quizId;
  // Only teachers may see which options are correct
  const showAnswers = req.role === "teacher";
  let total = 0;
  const [result] = await Question.findQuestionsByQuiz(quiz);
  const optionsByQuestion = await optionsOf(result);
  for (const item of result) {
    total += item.note;
    const options = optionsByQuestion.get(item.id) || [];
    item.options = showAnswers
      ? options
      : options.map(({ isCorrect, ...option }) => option);
    item.optionsIds = options.map((value) => value.id);
  }
  res.status(200).json({ data: { questions: result, scoreTotal: total } });
});

const getQuestionsQuizStudent = asyncHandler(async (req, res, next) => {
  const { quizId } = req.params;
  // A student opening the quiz starts their attempt (the timer runs on the server)
  let secondsLeft = null;
  if (req.role === "student") {
    await assertQuizAttemptAllowed(quizId, req.user.id);
    await StudentQuiz.markStarted(quizId, req.user.id);
    // the client shows this countdown; reopening the quiz resumes it
    [[{ secondsLeft }]] = await StudentQuiz.secondsLeft(quizId, req.user.id);
  }
  let total = 0;
  const [result] = await Question.findQuestionsByQuiz(quizId);
  const optionsByQuestion = await optionsOf(result);
  for (const item of result) {
    total += item.note;
    const options = optionsByQuestion.get(item.id) || [];
    item.options = options.map((option) => option.optionText);
    item.optionsIds = options.map((value) => value.id);
  }
  res.status(200).json({ data: { questions: result, scoreTotal: total, secondsLeft } });
});

module.exports = {
  addSingleQuestion,
  addMultipleQuestion,
  updateQuestion,
  deleteQuestion,
  getQuestionsQuiz,
  getQuestionsQuizStudent
};
