import { Navigate, Route, Routes, useParams } from "react-router-dom";
import AreaLayout from "../components/layout/AreaLayout";
import NotFound from "../pages/NotFound";
import Profile from "../pages/Profile";
import Search from "../pages/Search";
import StudentHome from "../pages/student/Home";
import StudentAssignments from "../pages/student/Assignments";
import StudentHistory from "../pages/student/History";
import Module from "../pages/student/Module";

// Old links used /student/:id/module/:id (the same param twice)
const LegacyModuleRedirect = () => {
  const { id, moduleId } = useParams();
  return <Navigate to={`/student/${id}/modules/${moduleId}`} replace />;
};

/** The pages below /student/:id, loaded on demand as one chunk. */
const StudentArea = () => (
  <Routes>
    <Route element={<AreaLayout />}>
      <Route path="profile" element={<Profile />} />
      <Route path="search" element={<Search />} />
      <Route index element={<StudentHome />} />
      <Route path="assignments" element={<StudentAssignments />} />
      <Route path="history" element={<StudentHistory />} />
      <Route path="modules/:moduleId/:tab?" element={<Module />} />
    </Route>
    <Route path="module/:moduleId" element={<LegacyModuleRedirect />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default StudentArea;
