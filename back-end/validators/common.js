const { body, query } = require("express-validator");
const ApiError = require("../utils/ApiError");

/** Route parameters that hold a database id. */
const ID_PARAMS = [
  "id",
  "userId",
  "studentId",
  "teacherId",
  "classId",
  "cohortId",
  "moduleId",
  "chapterId",
  "documentId",
  "quizId",
  "questionId",
  "assignmentId",
  "notificationId",
  "fileId",
  "moocId",
  "resourceId",
];

const POSITIVE_INT = /^[1-9]\d{0,9}$/;

/**
 * Reject a request whose id parameter is not a positive integer before any
 * access check or query runs: "/quiz/abc" is a 400, not a 404 or a 500.
 * router.param also covers the parameters of router.use() mount paths.
 */
const validateIdParams = (router) => {
  for (const name of ID_PARAMS) {
    router.param(name, (req, res, next, value) =>
      POSITIVE_INT.test(value)
        ? next()
        : next(new ApiError(`${name} must be a positive integer`, 400))
    );
  }
  return router;
};

/** Required trimmed text of at most `max` characters. */
const requiredText = (field, max, label = field) =>
  body(field)
    .exists({ values: "null" })
    .withMessage(`${label} is required`)
    .bail()
    .isString()
    .withMessage(`${label} must be text`)
    .bail()
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`)
    .bail()
    .isLength({ max })
    .withMessage(`${label} must be at most ${max} characters`);

/** Optional trimmed text of at most `max` characters. */
const optionalText = (field, max, label = field) =>
  body(field)
    .optional({ values: "null" })
    .isString()
    .withMessage(`${label} must be text`)
    .bail()
    .trim()
    .isLength({ max })
    .withMessage(`${label} must be at most ${max} characters`);

/** A database id in the body. */
const bodyId = (field, { optional = false } = {}) => {
  const chain = body(field);
  if (optional) chain.optional({ values: "falsy" });
  return chain
    .isInt({ min: 1 })
    .withMessage(`${field} must be a positive integer`)
    .bail()
    .toInt();
};

/** A non-empty array of database ids in the body. */
const bodyIdList = (field, { optional = false, allowEmpty = false } = {}) => {
  const chain = body(field);
  if (optional) chain.optional();
  return [
    chain
      .isArray({ min: allowEmpty ? 0 : 1 })
      .withMessage(`${field} must be ${allowEmpty ? "an" : "a non-empty"} array of ids`),
    body(`${field}.*`).isInt({ min: 1 }).withMessage(`${field} must only hold ids`).toInt(),
  ];
};

/** An ISO 8601 date and time in the body. */
const bodyDate = (field, { optional = false } = {}) => {
  const chain = body(field);
  if (optional) chain.optional({ values: "falsy" });
  else chain.exists({ values: "falsy" }).withMessage(`${field} is required`).bail();
  return chain.isISO8601().withMessage(`${field} must be a valid date`);
};

/** An http(s) URL: javascript: and data: links would be stored XSS. */
const httpUrl = (chain, label) =>
  chain
    .isURL({ protocols: ["http", "https"], require_protocol: true, require_tld: false })
    .withMessage(`${label} must be an http(s) URL`);

/** Optional search text in the query string. */
const searchQuery = (...fields) =>
  fields.map((field) =>
    query(field)
      .optional()
      .isString()
      .withMessage(`${field} must be text`)
      .bail()
      .trim()
      .isLength({ max: 255 })
      .withMessage(`${field} must be at most 255 characters`)
  );

/**
 * page, limit, sort and order of a list endpoint; `sortKeys` are the
 * names a route accepts for `sort`.
 */
const listQuery = (sortKeys) => [
  query("page").optional().isInt({ min: 1, max: 100000 }).withMessage("page must be a positive integer").toInt(),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be between 1 and 100").toInt(),
  query("sort").optional().isIn(sortKeys).withMessage(`sort must be one of: ${sortKeys.join(", ")}`),
  query("order").optional().isIn(["asc", "desc"]).withMessage("order must be asc or desc"),
];

module.exports = {
  listQuery,
  ID_PARAMS,
  validateIdParams,
  requiredText,
  optionalText,
  bodyId,
  bodyIdList,
  bodyDate,
  httpUrl,
  searchQuery,
};
