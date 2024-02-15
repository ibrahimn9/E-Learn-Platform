const { pino } = require("pino");
const config = require("../config/index");

/**
 * Application logger: JSON lines in production (one object per event,
 * easy to ship to a log service), human-readable output in development.
 * Secrets and session cookies are never written.
 */
const logger = pino({
  level: config.logLevel,
  redact: {
    paths: [
      "req.headers.cookie",
      "req.headers.authorization",
      'res.headers["set-cookie"]',
      "*.password",
      "*.newPassword",
    ],
    censor: "[redacted]",
  },
  ...(config.isDevelopment
    ? { transport: { target: "pino-pretty", options: { translateTime: "SYS:HH:MM:ss", ignore: "pid,hostname" } } }
    : {}),
});

module.exports = logger;
