import { useNavigate } from "react-router-dom";
import { useStateContext } from "../context/StateContext";
import auth from "../services/auth";

/**
 * Returns a function that ends the session: the server clears the httpOnly
 * cookie, the client forgets the user, and the browser goes to /auth.
 */
const useLogout = () => {
  const navigate = useNavigate();
  const { resetState } = useStateContext();

  return async () => {
    try {
      await auth.logout();
    } catch {
      // even if the request fails, the local session is closed
    }
    resetState();
    navigate("/auth", { replace: true });
  };
};

export default useLogout;
