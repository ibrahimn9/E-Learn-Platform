const crypto = require("crypto");
const { pinoHttp } = require("pino-http");
const logger = require("../utils/logger");

// A caller (load balancer, front-end) may pass its own request id
const VALID_ID = /^[\w-]{8,64}$/;

/**
 * One log line per request, tagged with a request id that is also sent back
 * in the X-Request-Id header (quote it when reporting a problem).
 */
const requestLogger = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const incoming = req.headers["x-request-id"];
    const id = typeof incoming === "string" && VALID_ID.test(incoming) ? incoming : crypto.randomUUID();
    res.setHeader("X-Request-Id", id);
    return id;
  },
  customLogLevel: (req, res, err) => {
    if (err || res.statusCode >= 500) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
  // the health check is polled constantly: keep it out of the logs
  autoLogging: { ignore: (req) => req.url === "/api/v1/health" },
  serializers: {
    req: (req) => ({ id: req.id, method: req.method, url: req.url }),
    res: (res) => ({ statusCode: res.statusCode }),
  },
});

module.exports = requestLogger;
