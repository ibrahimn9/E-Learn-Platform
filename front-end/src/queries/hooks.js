import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { keys } from "./keys";
import http from "../services/http";
import users from "../services/users";
import _class from "../services/class";
import cohort from "../services/cohort";
import moduleService from "../services/module";
import teacher from "../services/teacher";
import student from "../services/student";
import mooc from "../services/mooc";
import resource from "../services/resource";
import quiz from "../services/quiz";
import assignment from "../services/assignment";
import submission from "../services/submission";
import result from "../services/result";
import progress from "../services/progress";
import gradebook from "../services/gradebook";
import notifications from "../services/notifications";
import questionService from "../services/question";
import searchService from "../services/search";
import auditLog from "../services/auditLog";

/** `data` of the API envelope `{ message?, data, meta? }`. */
const body = (response) => response.data.data;

// ---------------------------------------------------------------- admin

/**
 * One page of the audit log, `{ data, meta }`. The previous page stays on
 * screen while the next one loads, so the table does not flash empty.
 */
export const useAuditLog = (params) =>
  useQuery({
    queryKey: keys.auditLog.page(params),
    queryFn: async () => (await auditLog.list(params)).data,
    placeholderData: keepPreviousData,
  });

/** Accounts created by the admin; without a role, students and teachers together. */
export const useUsers = (role) =>
  useQuery({
    queryKey: keys.users.byRole(role),
    queryFn: async () => (await users.getAll(role)).data,
  });

/** Classes in creation order (1CS, 2CS, ...). */
export const useClasses = () =>
  useQuery({
    queryKey: keys.classes,
    queryFn: async () => body(await _class.getAll()).sort((a, b) => a.id - b.id),
  });

export const useCohorts = () =>
  useQuery({ queryKey: keys.cohorts, queryFn: async () => body(await cohort.getAll()) });

export const useModules = () =>
  useQuery({ queryKey: keys.modules, queryFn: async () => (await moduleService.getAll()).data });

/** The editor of each module. */
export const useEditors = () =>
  useQuery({ queryKey: keys.editors, queryFn: async () => (await users.getAll("editor")).data });

/**
 * The admin dashboard: `accounts`, `content`, the students of each class
 * and the weekly `activity` (quizzes taken, work handed in).
 */
export const useStats = () =>
  useQuery({ queryKey: keys.stats, queryFn: async () => body(await http.get("/stats")) });

// -------------------------------------------------------------- teacher

/** A teacher's figures: their modules, the work to grade, the deadlines coming up. */
export const useTeacherDashboard = (teacherId) =>
  useQuery({
    queryKey: keys.teacherDashboard.of(teacherId),
    enabled: Boolean(teacherId),
    queryFn: async () => body(await teacher.getDashboard(teacherId)),
  });

/** What each teacher page loads for every one of its modules. */
const moduleParts = {
  moocs: (module) => mooc.getMoocsByModule(module.id),
  resources: (module) => resource.getResourcesByModule(module.id),
  quiz: (module) => quiz.getQuizByModule(module.id),
  assignments: (module, teacherId) => assignment.getAll(teacherId, module.id),
};

/**
 * The teacher's modules (chapters and documents included). With `part`, each
 * module also carries that list, loaded in parallel: `module.moocs`,
 * `module.resources`, `module.quiz` or `module.assignments`.
 * @param {number | undefined} teacherId
 * @param {keyof moduleParts} [part]
 * @param {object} [options]  extra useQuery options, e.g. refetchInterval
 */
export const useTeacherModules = (teacherId, part, options = {}) =>
  useQuery({
    ...options,
    queryKey: keys.teacherModules.list(teacherId, part),
    enabled: Boolean(teacherId),
    queryFn: async () => {
      const modules = body(await teacher.getMyModules(teacherId));
      if (!part) return modules;
      return Promise.all(
        modules.map(async (module) => ({
          ...module,
          [part]: body(await moduleParts[part](module, teacherId)),
        }))
      );
    },
  });

/** A quiz with its questions and their options (teacher view, answers included). */
export const useQuizQuestions = (quizId) =>
  useQuery({
    queryKey: keys.quizQuestions(quizId),
    queryFn: async () => body(await quiz.getQuestionsByQuiz(quizId)),
  });

/** Students who took a quiz, with their score. */
export const useQuizResults = (quizId) =>
  useQuery({
    queryKey: keys.quizResults(quizId),
    queryFn: async () => body(await result.getPassedStudents(quizId)),
  });

/** A quiz's answers next to the right ones: the student's own, or `studentId`'s for a teacher. */
export const useQuizReview = (quizId, studentId) =>
  useQuery({
    queryKey: keys.quizReview(quizId, studentId),
    enabled: Boolean(quizId),
    queryFn: async () => body(await result.getReview(quizId, studentId)),
  });

/** The module's question bank, filtered by `search`. */
export const useQuestionBank = (moduleId, search = "") =>
  useQuery({
    queryKey: keys.questionBank(moduleId, search),
    enabled: Boolean(moduleId),
    queryFn: async () => body(await questionService.getBank(moduleId, search || undefined)),
  });

/** Work handed in for one assignment. */
export const useSubmissions = (assignmentId) =>
  useQuery({
    queryKey: keys.submissions(assignmentId),
    queryFn: async () => body(await submission.getSubmissions(assignmentId)),
  });

// -------------------------------------------------------------- student

const semesterOrder = (module) => (module.semester === "S2" ? 1 : 0);

/** The student's modules, first semester first. */
export const useStudentModules = (studentId) =>
  useQuery({
    queryKey: keys.studentModules(studentId),
    enabled: Boolean(studentId),
    queryFn: async () =>
      body(await student.getModulesByStudentId(studentId)).sort(
        (a, b) => semesterOrder(a) - semesterOrder(b)
      ),
  });

/** One module with everything its tabs show, loaded in parallel. */
export const useModuleContent = (moduleId) =>
  useQuery({
    queryKey: keys.moduleContent(moduleId),
    queryFn: async () => {
      const [details, moocs, chapters, resources, quizzes, assignments] = await Promise.all([
        moduleService.getModuleById(moduleId),
        mooc.getMoocsByModule(moduleId),
        teacher.getChaptersByModuleId(moduleId),
        resource.getResourcesByModule(moduleId),
        quiz.getQuizByModule(moduleId),
        assignment.getStudentAssignments(moduleId),
      ]);
      return {
        ...body(details),
        moocs: body(moocs) ?? [],
        chapters: body(chapters) ?? [],
        resources: body(resources) ?? [],
        quiz: body(quizzes) ?? [],
        assignments: body(assignments) ?? [],
      };
    },
  });

/** Every assignment of the student's modules with its status. */
export const useMyAssignments = () =>
  useQuery({
    queryKey: keys.myAssignments,
    queryFn: async () => body(await assignment.getMyAssignments()),
  });

/** The student's own submissions, with the teacher's evaluation if any. */
export const useMySubmissions = () =>
  useQuery({
    queryKey: keys.mySubmissions,
    queryFn: async () => body(await submission.getStudentAssignments()),
  });

/** The student's quiz results in a module. */
export const useMyResults = (moduleId) =>
  useQuery({
    queryKey: keys.myResults(moduleId),
    queryFn: async () => body(await result.getUserResults(moduleId)),
  });

/**
 * What the student finished in a module: `documents` (ids), `videos`
 * ({ moocId, position, completed }) and the `summary` with the percentage.
 */
export const useModuleProgress = (moduleId) =>
  useQuery({
    queryKey: keys.moduleProgress(moduleId),
    queryFn: async () => body(await progress.getModuleProgress(moduleId)),
  });

/** A module's gradebook: `quizzes`, `assignments` and the `students` with their marks. */
export const useGradebook = (moduleId) =>
  useQuery({
    queryKey: keys.gradebook(moduleId),
    enabled: Boolean(moduleId),
    queryFn: async () => body(await gradebook.getGradebook(moduleId)),
  });

/** The quizzes a student took and the work they handed in, newest first. */
export const useStudentHistory = (studentId) =>
  useQuery({
    queryKey: keys.studentHistory(studentId),
    enabled: Boolean(studentId),
    queryFn: async () => body(await student.getHistory(studentId)),
  });

// -------------------------------------------------------- notifications

/** How often the bell asks for new notifications. */
export const NOTIFICATIONS_POLL_MS = 60 * 1000;

/** The latest notifications and the unread count (`{ items, unread }`), refreshed every minute. */
export const useNotifications = ({ enabled = true } = {}) =>
  useQuery({
    queryKey: keys.notifications,
    enabled,
    refetchInterval: NOTIFICATIONS_POLL_MS,
    queryFn: async () => {
      const response = await notifications.list({ limit: 20 });
      return { items: response.data.data, unread: response.data.meta.unread };
    },
  });

// --------------------------------------------------------------- search

/** Modules, documents and videos matching `q` (2 characters at least). */
export const useSearch = (q) =>
  useQuery({
    queryKey: keys.search(q),
    enabled: q.trim().length >= 2,
    queryFn: async () => body(await searchService.search(q.trim())),
  });
