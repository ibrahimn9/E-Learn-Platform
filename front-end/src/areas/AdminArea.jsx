import { Route, Routes } from "react-router-dom";
import AreaLayout from "../components/layout/AreaLayout";
import NotFound from "../pages/NotFound";
import Profile from "../pages/Profile";
import Search from "../pages/Search";
import AdminHome from "../pages/admin/Home";
import Teacher from "../pages/admin/Teacher";
import Student from "../pages/admin/Student";
import CreateCohort from "../pages/admin/CreateCohort";
import CreateModules from "../pages/admin/CreateModules";
import ActivityLog from "../pages/admin/ActivityLog";

/** The pages below /admin/:id, loaded on demand as one chunk (with the dashboard charts). */
const AdminArea = () => (
  <Routes>
    <Route element={<AreaLayout />}>
      <Route path="profile" element={<Profile />} />
      <Route path="search" element={<Search />} />
      <Route index element={<AdminHome />} />
      <Route path="manage-teachers" element={<Teacher />} />
      <Route path="manage-students" element={<Student />} />
      <Route path="manage-cohorts" element={<CreateCohort />} />
      <Route path="manage-modules" element={<CreateModules />} />
      <Route path="activity-log" element={<ActivityLog />} />
    </Route>
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default AdminArea;
