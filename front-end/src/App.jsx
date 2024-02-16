import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import { Authentication, Landing, ResetPassword, VerifyEmail } from "./pages";
import AdminHome from "./pages/admin/Home";
import TeacherHome from "./pages/teacher/Home";
import StudentHome from "./pages/student/Home";
import { Teacher, Student, CreateCohort, CreateModules } from "./pages/admin";
import CourseManagement from "./pages/teacher/CourseManagement";
import {
  MoocManagement,
  Resource,
  CreateQuiz,
  QuizResults,
  Assignment,
  AssignmentAnswers,
} from "./pages/teacher";
import { useStateContext } from "./context/StateContext";
import Module from "./pages/student/Module";
import SessionWatcher from "./components/SessionWatcher";
import ProtectedRoute from "./components/ProtectedRoute";
import StudentAssignments from "./pages/student/Assignments";
import NotFound from "./pages/NotFound";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import AreaLayout from "./components/layout/AreaLayout";

// Old links used /student/:id/module/:id (the same param twice)
const LegacyModuleRedirect = () => {
  const { id, moduleId } = useParams();
  return <Navigate to={`/student/${id}/modules/${moduleId}`} replace />;
};

/** A crash shows a recovery screen; going to another page clears it. */
const RouteErrorBoundary = ({ children }) => {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
};

const App = () => {
  const { authStatus } = useStateContext();

  // nothing user-specific renders before the session check is done
  if (authStatus === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EFF5FF]" role="status">
        <p className="text-gray">Loading...</p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <SessionWatcher />
      <RouteErrorBoundary>
        <Routes>
          <Route exact path="/" element={<Landing />} />

          <Route path="/auth" element={<Authentication />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email/:userId/:token" element={<VerifyEmail />} />

          <Route path="/admin/:id" element={<ProtectedRoute role="admin" />}>
            <Route element={<AreaLayout />}>
              <Route index element={<AdminHome />} />
              <Route path="manage-teachers" element={<Teacher />} />
              <Route path="manage-students" element={<Student />} />
              <Route path="manage-cohorts" element={<CreateCohort />} />
              <Route path="manage-modules" element={<CreateModules />} />
            </Route>
          </Route>

          <Route path="/teacher/:id" element={<ProtectedRoute role="teacher" />}>
            <Route element={<AreaLayout />}>
              <Route index element={<TeacherHome />} />
              <Route path="course-management" element={<CourseManagement />} />
              <Route path="mooc-management" element={<MoocManagement />} />
              <Route path="resource-management" element={<Resource />} />
              <Route path="quiz-management" element={<CreateQuiz />} />
              <Route path="quiz-management/:idQuiz" element={<QuizResults />} />
              <Route path="assignment-management" element={<Assignment />} />
              <Route path="assignment-management/:idAssignment" element={<AssignmentAnswers />} />
            </Route>
          </Route>

          <Route path="/student/:id" element={<ProtectedRoute role="student" />}>
            <Route element={<AreaLayout />}>
              <Route index element={<StudentHome />} />
              <Route path="assignments" element={<StudentAssignments />} />
              <Route path="modules/:moduleId/:tab?" element={<Module />} />
              <Route path="module/:moduleId" element={<LegacyModuleRedirect />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </RouteErrorBoundary>
    </BrowserRouter>
  );
};

export default App;
