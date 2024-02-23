import { Route, Routes } from "react-router-dom";
import AreaLayout from "../components/layout/AreaLayout";
import NotFound from "../pages/NotFound";
import Profile from "../pages/Profile";
import Search from "../pages/Search";
import TeacherHome from "../pages/teacher/Home";
import CourseManagement from "../pages/teacher/CourseManagement";
import MoocManagement from "../pages/teacher/MoocManagement";
import Resource from "../pages/teacher/Resource";
import CreateQuiz from "../pages/teacher/CreateQuiz";
import QuizResults from "../pages/teacher/QuizResults";
import Assignment from "../pages/teacher/Assignment";
import AssignmentAnswers from "../pages/teacher/AssignmentAnswers";
import Gradebook from "../pages/teacher/Gradebook";

/** The pages below /teacher/:id, loaded on demand as one chunk. */
const TeacherArea = () => (
  <Routes>
    <Route element={<AreaLayout />}>
      <Route path="profile" element={<Profile />} />
      <Route path="search" element={<Search />} />
      <Route index element={<TeacherHome />} />
      <Route path="course-management" element={<CourseManagement />} />
      <Route path="mooc-management" element={<MoocManagement />} />
      <Route path="resource-management" element={<Resource />} />
      <Route path="quiz-management" element={<CreateQuiz />} />
      <Route path="quiz-management/:idQuiz" element={<QuizResults />} />
      <Route path="assignment-management" element={<Assignment />} />
      <Route path="assignment-management/:idAssignment" element={<AssignmentAnswers />} />
      <Route path="gradebook/:moduleId?" element={<Gradebook />} />
    </Route>
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default TeacherArea;
