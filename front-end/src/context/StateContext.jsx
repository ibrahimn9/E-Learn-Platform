import { createContext, useCallback, useContext, useEffect, useState } from "react";
import auth from "../services/auth";
import { sessionFrom } from "../utils/user";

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

  //admin
  const [refetchTeachers, setRefetchTeachers] = useState(false);
  const [refetchStudents, setRefetchStudents] = useState(false);
  const [refetchCohorts, setRefetchCohorts] = useState(false);
  const [refetchModules, setRefetchModules] = useState(false);
  const [refetchTModules, setRefetchTModules] = useState(false);

  //teacher
  const [isSideBarOpen, setIsSideBarOpen] = useState(false);

  /** Forget everything about the signed-in user (after logout). */
  const resetState = useCallback(() => {
    setUserData({});
    setRefetchTeachers(false);
    setRefetchStudents(false);
    setRefetchCohorts(false);
    setRefetchModules(false);
    setRefetchTModules(false);
    setIsSideBarOpen(false);
  }, []);

  return (
    <Context.Provider
      value={{
        userData,
        setUserData,
        authStatus,
        refetchTeachers,
        setRefetchTeachers,
        refetchStudents,
        setRefetchStudents,
        refetchCohorts,
        setRefetchCohorts,
        refetchModules,
        setRefetchModules,
        refetchTModules,
        setRefetchTModules,
        resetState,
      }}
    >
      {children}
    </Context.Provider>
  );
};

export const useStateContext = () => useContext(Context);
