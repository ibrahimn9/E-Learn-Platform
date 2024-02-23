/**
 * Query keys in one place. A mutation invalidates the narrowest prefix that
 * covers what it changed, e.g. `keys.teacherModules.all` after a chapter is
 * added refreshes every teacher page that lists modules.
 */
export const keys = {
  users: {
    all: ["users"],
    byRole: (/** @type {string} */ role) => ["users", role || "all"],
  },
  classes: ["classes"],
  cohorts: ["cohorts"],
  modules: ["modules"],
  editors: ["modules", "editors"],
  stats: ["stats"],
  auditLog: {
    all: ["audit-log"],
    page: (/** @type {object} */ params) => ["audit-log", params],
  },
  notifications: ["notifications"],
  search: (/** @type {string} */ q) => ["search", q],
  teacherDashboard: {
    all: ["teacher-dashboard"],
    of: (/** @type {number} */ teacherId) => ["teacher-dashboard", teacherId],
  },
  teacherModules: {
    all: ["teacher-modules"],
    list: (/** @type {number} */ teacherId, /** @type {string} */ part) => [
      "teacher-modules",
      teacherId,
      part,
    ],
  },
  studentModules: (/** @type {number} */ studentId) => ["student-modules", studentId],
  studentHistory: (/** @type {number} */ studentId) => ["student-history", studentId],
  moduleContent: (/** @type {number|string} */ moduleId) => ["module-content", String(moduleId)],
  myAssignments: ["my-assignments"],
  mySubmissions: ["my-submissions"],
  myResults: (/** @type {number|string} */ moduleId) => ["my-results", String(moduleId)],
  moduleProgress: (/** @type {number|string} */ moduleId) => ["module-progress", String(moduleId)],
  quizQuestions: (/** @type {number|string} */ quizId) => ["quiz-questions", String(quizId)],
  quizResults: (/** @type {number|string} */ quizId) => ["quiz-results", String(quizId)],
  quizReview: (
    /** @type {number|string} */ quizId,
    /** @type {number|string|undefined} */ studentId
  ) => ["quiz-review", String(quizId), studentId ? String(studentId) : "mine"],
  questionBank: (/** @type {number|string} */ moduleId, /** @type {string} */ search) => [
    "question-bank",
    String(moduleId),
    search,
  ],
  submissions: (/** @type {number|string} */ assignmentId) => ["submissions", String(assignmentId)],
  gradebook: (/** @type {number|string} */ moduleId) => ["gradebook", String(moduleId)],
};
