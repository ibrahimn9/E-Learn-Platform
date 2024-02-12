import { createContext, useContext, useState } from "react";

const Context = createContext();

export const StateContext = ({ children }) => {
  const [userData, setUserData] = useState({});

  //admin
  const [refetchTeachers, setRefetchTeachers] = useState(false);
  const [refetchStudents, setRefetchStudents] = useState(false);
  const [refetchCohorts, setRefetchCohorts] = useState(false);
  const [refetchModules, setRefetchModules] = useState(false);
  const [refetchTModules, setRefetchTModules] = useState(false);

  //teacher
  const [selectedItem, setSelectedItem] = useState(0);
  const [isSideBarOpen, setIsSideBarOpen] = useState(false);

  /** Forget everything about the signed-in user (after logout). */
  const resetState = () => {
    setUserData({});
    setRefetchTeachers(false);
    setRefetchStudents(false);
    setRefetchCohorts(false);
    setRefetchModules(false);
    setRefetchTModules(false);
    setSelectedItem(0);
    setIsSideBarOpen(false);
  };

  return (
    <Context.Provider
      value={{
        userData,
        setUserData,
        refetchTeachers,
        setRefetchTeachers,
        refetchStudents,
        setRefetchStudents,
        refetchCohorts,
        setRefetchCohorts,
        refetchModules,
        setRefetchModules,
        selectedItem,
        setSelectedItem,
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
