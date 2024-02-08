const ApiError = require("../utils/ApiError");

/**
 * The quiz a request is about, under one name: `quizId`.
 * The route parameter wins over the body/query, so the access check and
 * the controller always look at the same quiz.
 */
const quizIdFrom = (req) => {
  const raw =
    (req.params && req.params.quizId) ??
    (req.body && req.body.quizId) ??
    (req.query && req.query.quizId);
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
};

/** Sets req.quizId, or answers 400 when no valid quiz id was sent. */
const resolveQuizId = (req, res, next) => {
  const id = quizIdFrom(req);
  if (!id) return next(new ApiError("A valid quizId is required", 400));
  req.quizId = id;
  return next();
};

module.exports = { quizIdFrom, resolveQuizId };
