/**
 * The Express application: middleware, routes and error handling.
 * It does not listen on a port, so tests can drive it with supertest;
 * index.js starts the HTTP server.
 */
const express = require("express");
const cookieParser = require("cookie-parser");
const globalError = require("./middlewares/errorHandler.js");
const ApiError = require("./utils/ApiError.js");
const { mountProtectedFiles } = require("./middlewares/fileAccess.js");
const csrfProtection = require("./middlewares/csrf.js");
const cors = require("cors");
const helmet = require("helmet").default;
const hpp = require("hpp");
const config = require("./config/index");
const requestLogger = require("./middlewares/requestLogger");
const apiRoutes = require("./routes");
const apiDocs = require("./routes/docs");
const app = express();

// Behind a reverse proxy (nginx, a load balancer) the client IP and protocol
// come from X-Forwarded-*: rate limits and secure cookies depend on them
app.set("trust proxy", config.trustProxy);

// request id + one structured log line per request (first, so everything is tagged)
app.use(requestLogger);

// Only the configured front-end may call the API with credentials
const allowedOrigins = config.corsOrigins;
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / non-browser requests (no Origin header)
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new ApiError(`Origin ${origin} is not allowed by CORS`, 403));
    },
    credentials: true,
  })
);

// Security headers. Uploaded media is served to the front-end origin.
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.disable("x-powered-by");

// Body parsers with strict size limits (files go through multer)
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));
// Protect against HTTP parameter pollution (?a=1&a=2)
app.use(hpp());
app.use(cookieParser());


// CSRF protection for state-changing API calls
app.use("/api", csrfProtection);

// Uploaded files are only served to users allowed to see them
mountProtectedFiles(app);

app.use("/api/v1", apiRoutes);
// The OpenAPI document and its browsable page
app.use("/api", apiDocs);

// For Unmounted Url
app.all("*", (req, res, next) => {
  next(new ApiError(`Can't find ${req.method} ${req.originalUrl.split("?")[0]}`, 404));
});

// Global error handling middleware for express
app.use(globalError);

module.exports = app;
