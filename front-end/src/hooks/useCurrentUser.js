import { useStateContext } from "../context/StateContext";

/** The signed-in user ({ id, fullName, ... }) and role; never read ids from the URL. */
const useCurrentUser = () => {
  const { userData } = useStateContext();
  return { user: userData?.userData ?? null, role: userData?.role ?? null };
};

export default useCurrentUser;
