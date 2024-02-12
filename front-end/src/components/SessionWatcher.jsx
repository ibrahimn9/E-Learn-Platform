import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useStateContext } from "../context/StateContext";
import { SESSION_EXPIRED_EVENT } from "../services/http";

const PUBLIC_PATHS = ["/", "/auth", "/reset-password"];

/**
 * When an API call answers 401 (expired or revoked session), forget the
 * user and go to the sign-in page. Renders nothing.
 */
const SessionWatcher = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { resetState } = useStateContext();

  useEffect(() => {
    const onExpired = () => {
      if (PUBLIC_PATHS.includes(pathname) || pathname.startsWith("/verify-email")) return;
      resetState();
      navigate("/auth", { replace: true, state: { from: pathname, reason: "expired" } });
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [navigate, pathname, resetState]);

  return null;
};

export default SessionWatcher;
