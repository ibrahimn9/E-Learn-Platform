const ApiError = require("./ApiError");
const StudentQuiz = require("../model/quiz_student-association.model");

/**
 * Check that a student may open (or submit) a quiz right now.
 * Throws an ApiError explaining why not; returns the attempt row otherwise.
 */
const assertQuizAttemptAllowed = async (quizId, studentId, { submitting = false } = {}) => {
  const [[attempt]] = await StudentQuiz.findAttempt(quizId, studentId);
  if (!attempt) {
    throw new ApiError("There is no quiz for this id", 404);
  }
  if (!attempt.attemptId) {
    throw new ApiError("This quiz is not assigned to you", 403);
  }
  if (attempt.quizTaken) {
    throw new ApiError("You already submitted this quiz", 409);
  }
  if (attempt.notOpenYet) {
    throw new ApiError("This quiz is not open yet", 403);
  }
  if (attempt.deadlinePassed) {
    throw new ApiError("The deadline of this quiz has passed", 403);
  }
  if (submitting && !attempt.startedAt) {
    throw new ApiError("Open the quiz before submitting it", 400);
  }
  if (attempt.timeUp) {
    throw new ApiError("The time allowed for this quiz is over", 403);
  }
  return attempt;
};

module.exports = { assertQuizAttemptAllowed };
