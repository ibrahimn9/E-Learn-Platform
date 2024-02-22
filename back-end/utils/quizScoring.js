const { normalizeAnswer } = require("./questionTypes");

/** Option ids as a Set of numbers ("12" and 12 are the same option). */
const toIdSet = (ids) =>
  new Set((Array.isArray(ids) ? ids : []).map(Number).filter(Number.isInteger));

/**
 * A question is answered correctly when the student ticked exactly the
 * right options: same set, in any order, duplicates ignored.
 */
const isCorrectAnswer = (rightOptionIds, chosenOptionIds) => {
  const right = toIdSet(rightOptionIds);
  const chosen = toIdSet(chosenOptionIds);
  if (right.size !== chosen.size) return false;
  for (const id of right) {
    if (!chosen.has(id)) return false;
  }
  return true;
};

/** A short answer is right when it matches one accepted answer, ignoring case, accents and spacing. */
const isAcceptedAnswer = (acceptedAnswers, answer) => {
  const given = normalizeAnswer(answer);
  return given !== "" && acceptedAnswers.some((accepted) => normalizeAnswer(accepted) === given);
};

/**
 * Whether a response answers a question: short answers by their text,
 * the other types by the set of options chosen.
 * @param {{ type: string }} question
 * @param {{ id: number, optionText: string }[]} rightOptions  the question's correct options
 * @param {{ userOptions?: unknown[], answer?: string } | undefined} response
 */
const isQuestionAnswered = (question, rightOptions, response) => {
  if (!response) return false;
  if (question.type === "short_answer") {
    return isAcceptedAnswer(
      rightOptions.map((option) => option.optionText),
      response.answer
    );
  }
  return isCorrectAnswer(
    rightOptions.map((option) => option.id),
    response.userOptions
  );
};

module.exports = { isCorrectAnswer, isAcceptedAnswer, isQuestionAnswered };
