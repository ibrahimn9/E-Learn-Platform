import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Landing from "./pages/Landing";
import NotFound from "./pages/NotFound";
import { useStateContext } from "./context/StateContext";
import SessionWatcher from "./components/SessionWatcher";
import ProtectedRoute from "./components/ProtectedRoute";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import PageLoader from "./components/ui/PageLoader";

// Each role's area, and the pages around signing in, download only when
// they are opened: a student never loads the admin charts.
const AdminArea = lazy(() => import("./areas/AdminArea"));
const TeacherArea = lazy(() => import("./areas/TeacherArea"));
const StudentArea = lazy(() => import("./areas/StudentArea"));
const Authentication = lazy(() => import("./pages/Authentication"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail"));

/** A crash shows a recovery screen; going to another page clears it. */
const RouteErrorBoundary = ({ children }) => {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
};

const App = () => {
  const { authStatus } = useStateContext();

  // nothing user-specific renders before the session check is done
  if (authStatus === "loading") return <PageLoader />;

  return (
    <BrowserRouter>
      <SessionWatcher />
      <RouteErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Landing />} />

            <Route path="/auth" element={<Authentication />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/verify-email/:userId/:token" element={<VerifyEmail />} />

            {/* ProtectedRoute checks the session and the role, the area renders its pages */}
            <Route
              path="/admin/:id/*"
              element={
                <ProtectedRoute role="admin">
                  <AdminArea />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/:id/*"
              element={
                <ProtectedRoute role="teacher">
                  <TeacherArea />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/:id/*"
              element={
                <ProtectedRoute role="student">
                  <StudentArea />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </BrowserRouter>
  );
};

export default App;
