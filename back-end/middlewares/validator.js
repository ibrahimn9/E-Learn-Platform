const { validationResult } = require("express-validator");
const ApiError = require("../utils/ApiError");

/**
 * Fails the request with a 400 when a validation chain failed. The error
 * goes through the error middleware, so an uploaded file is discarded too.
 * The body keeps the first message for display and every failure for forms.
 */
const validatorMiddleware = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result
    .array({ onlyFirstError: true })
    .map((error) => ({ field: error.type === "field" ? error.path : null, message: error.msg }));
  const err = new ApiError(errors[0].message, 400);
  err.details = { errors };
  next(err);
};

module.exports = validatorMiddleware;
