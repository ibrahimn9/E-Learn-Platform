import React from "react";
import { Navigate, Outlet, useLocation, useParams } from "react-router-dom";
import { useStateContext } from "../context/StateContext";
import Forbidden from "../pages/Forbidden";

/**
 * Layout route for one role's area (/admin/:id, /teacher/:id, /student/:id):
 * - anonymous visitors go to /auth (and come back after signing in),
 * - a signed-in user with another role gets the 403 page,
 * - an :id that is not the user's own is replaced by their id.
 */
const ProtectedRoute = ({ role }) => {
  const { authStatus, userData } = useStateContext();
  const { id } = useParams();
  const location = useLocation();

  if (authStatus !== "authenticated") {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }
  if (userData.role !== role) {
    return <Forbidden home={`/${userData.role}/${userData.userData.id}`} />;
  }
  const ownId = String(userData.userData.id);
  if (id !== undefined && id !== ownId) {
    const prefix = `/${role}/${id}`;
    const fixed = `/${role}/${ownId}${location.pathname.slice(prefix.length)}`;
    return <Navigate to={fixed + location.search} replace />;
  }
  return <Outlet />;
};

export default ProtectedRoute;
