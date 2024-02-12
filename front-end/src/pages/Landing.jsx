import React from "react";
import { Navigate } from "react-router-dom";
import { useStateContext } from "../context/StateContext";

/** Sends signed-in users to their home page and everyone else to sign in. */
const Landing = () => {
  const { authStatus, userData } = useStateContext();

  if (authStatus === "authenticated") {
    return <Navigate to={`/${userData.role}/${userData.userData.id}`} replace />;
  }
  return <Navigate to="/auth" replace />;
};

export default Landing;
