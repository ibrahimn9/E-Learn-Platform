import { createContext, useCallback, useContext, useEffect, useState } from "react";
import auth from "../services/auth";
import { sessionFrom } from "../utils/user";
import { queryClient } from "../queries/client";

const Context = createContext(null);

export const StateContext = ({ children }) => {
  const [userData, setUserData] = useState(/** @type {import("../utils/user").Session} */ ({}));
  // the session is restored once, from the httpOnly cookie, when the app starts
  const [sessionChecked, setSessionChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    auth
      .me()
      .then((response) => !cancelled && setUserData(sessionFrom(response)))
      .catch(() => {
        // 401: nobody is signed in
      })
      .finally(() => !cancelled && setSessionChecked(true));
    return () => {
      cancelled = true;
    };
  }, []);

  /** "loading" until the first check is done, then "authenticated" or "anonymous". */
  const authStatus = !sessionChecked
    ? "loading"
    : userData?.userData?.id
      ? "authenticated"
      : "anonymous";

  /** Forget everything about the signed-in user (after logout), cached server data included. */
  const resetState = useCallback(() => {
    setUserData({});
    queryClient.clear();
  }, []);

  return (
    <Context.Provider
      value={{
        userData,
        setUserData,
        authStatus,
        resetState,
      }}
    >
      {children}
    </Context.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs with its provider
export const useStateContext = () => useContext(Context);
