import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { Authentication, Landing, ResetPassword, VerifyEmail } from "./pages";
import AdminHome from "./pages/admin/Home";
import TeacherHome from "./pages/teacher/Home";
import StudentHome from "./pages/student/Home";
import { Teacher, Student, CreateCohort, CreateModules } from "./pages/admin";
import CourseManagement from "./pages/teacher/CourseManagement";
import { MoocManagement, Resource, CreateQuiz, QuizResults, Assignment, AssignmentAnswers } from "./pages/teacher";
import { useStateContext } from "./context/StateContext";
import auth from "./services/auth";
import Module from "./pages/student/Module";
import SessionWatcher from "./components/SessionWatcher";
import StudentAssignments from "./pages/student/Assignments";

// Old links used /student/:id/module/:id (the same param twice)
const LegacyModuleRedirect = () => {
  const { studentId, moduleId } = useParams();
  return <Navigate to={`/student/${studentId}/modules/${moduleId}`} replace />;
};

const App = () => {
  
  const { userData, setUserData } = useStateContext();

  // Restore the session from the httpOnly cookie (not readable from JS).
  const loadSession = async () => {
    try {
      const response = await auth.me();
      setUserData(response.data);
    } catch (error) {
      // 401: not logged in
    }
  };

  useEffect(() => {
    if (!userData?.userData?.id) {
      loadSession();
    }
  }, []);

  return (
    <BrowserRouter>
      <SessionWatcher />
      <Routes>
        <Route exact path="/" element={<Landing />} />

        <Route path="/auth" element={<Authentication />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email/:userId/:token" element={<VerifyEmail />} />

        <Route path="/admin/:id" element={<AdminHome />} />
        <Route path="/admin/:id/manage-teachers" element={<Teacher />} />
        <Route path="/admin/:id/manage-students" element={<Student />} />
        <Route path="/admin/:id/manage-cohorts" element={<CreateCohort />} />
        <Route path="/admin/:id/manage-modules" element={<CreateModules />} />

        <Route path="/teacher/:id" element={<TeacherHome />} />
        <Route
          path="/teacher/:id/course-management"
          element={<CourseManagement />}
        />
        <Route
          path="/teacher/:id/mooc-management"
          element={<MoocManagement />}
        />
        <Route path="/teacher/:id/resource-management" element={<Resource />} />
        <Route path="/teacher/:id/quiz-management" element={<CreateQuiz />} />
        <Route path="/teacher/:id/assignment-management" element={<Assignment />} />
        <Route path="/teacher/:id/quiz-management/:idQuiz" element={<QuizResults />} />
        <Route path="/teacher/:id/assignment-management/:idAssignment" element={<AssignmentAnswers />} />

        <Route path="/student/:id" element={<StudentHome />} />
        <Route path="/student/:id/assignments" element={<StudentAssignments />} />
        <Route path="/student/:studentId/modules/:moduleId" element={<Module />} />
        <Route path="/student/:studentId/module/:moduleId" element={<LegacyModuleRedirect />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
