/**
 * Runs before every integration test file (and in global setup): point the
 * app at a throwaway database. DB_HOST, DB_PORT, DB_USER and DB_PASSWORD
 * come from the environment or back-end/.env, like for the app.
 */
process.env.NODE_ENV = "test";
process.env.DB_NAME = process.env.TEST_DB_NAME || "elearn_test";
process.env.JWT_SECRET_KEY = process.env.JWT_SECRET_KEY || "jest-only-secret-0123456789abcdef";
process.env.FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

module.exports = {}; // loaded for its side effects only
