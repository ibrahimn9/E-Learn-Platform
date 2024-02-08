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

module.exports = { isCorrectAnswer };
