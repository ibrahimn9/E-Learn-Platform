/**
 * The Express application: middleware, routes and error handling.
 * It does not listen on a port, so tests can drive it with supertest;
 * index.js starts the HTTP server.
 */
const express = require("express");
const cookieParser = require("cookie-parser");
const globalError = require("./middlewares/errorHandler.js");
const routerAuth = require("./routes/authRoute.js");
const cohortRoute = require("./routes/cohortRoute");
const moduleRoute = require("./routes/moduleRoute");
const classRoute = require("./routes/classRoute.js");
const adminRoute = require("./routes/adminRoute.js");
const userRoute = require("./routes/userRoute.js");
const moocRoute = require("./routes/moocRoute.js");
const teacherRoute = require("./routes/teacherRoute.js");
const chapterRoute = require("./routes/chapterRoute.js");
const documentRoute = require("./routes/documentRoute.js");
const studentRoute = require("./routes/studentRoute.js");
const resourceRoute = require("./routes/resourceRoute.js");
const questionRoute = require("./routes/questionRoute.js");
const resultRoute = require("./routes/resultRoute");
const quizRoute = require("./routes/quizRoute.js");
const submissionRoute = require("./routes/submissionRoute.js");
const progressRoute = require("./routes/progressRoute");
const assignmentRoute = require("./routes/assignmentRoute.js");
const ApiError = require("./utils/ApiError.js");
const { mountProtectedFiles } = require("./middlewares/fileAccess.js");
const csrfProtection = require("./middlewares/csrf.js");
const cors = require("cors");
const helmet = require("helmet");
const hpp = require("hpp");
const config = require("./config/index");
const requestLogger = require("./middlewares/requestLogger");
const { health } = require("./controllers/healthController");
const app = express();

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

app.set("view engine", "ejs");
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

// Health check (no auth): reports whether the database is reachable
app.get("/api/v1/health", health);

app.use("/api/v1/auth", routerAuth);
app.use("/api/v1/cohort", cohortRoute);
app.use("/api/v1/module", moduleRoute);
app.use("/api/v1/class", classRoute);
app.use("/api/v1/users", userRoute);
app.use("/api/v1/admin", adminRoute);
app.use("/api/v1/moocs", moocRoute);
app.use("/api/v1/resource", resourceRoute);
app.use("/api/v1/teacher/chapter", chapterRoute);
app.use("/api/v1/teacher/document", documentRoute);
app.use("/api/v1/teacher", teacherRoute);
app.use("/api/v1/student", studentRoute);
app.use("/api/v1/questions", questionRoute);
app.use("/api/v1/quiz", quizRoute);
app.use("/api/v1/result", resultRoute);
app.use("/api/v1/assignment", assignmentRoute);
app.use("/api/v1/submission", submissionRoute);
app.use("/api/v1/progress", progressRoute);


// For Unmounted Url
app.all("*", (req, res, next) => {
  next(new ApiError(`Can't find this route: ${req.originalUrl}`, 404));
});

// Global error handling middleware for express
app.use(globalError);

module.exports = app;
