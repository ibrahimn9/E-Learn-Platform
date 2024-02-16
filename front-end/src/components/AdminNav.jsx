import { IoMdNotificationsOutline } from "react-icons/io";
import images from "../constants/images";
import { Link } from "react-router-dom";
import { useStateContext } from "../context/StateContext";
import UserMenu from "./UserMenu";
import useLogout from "../hooks/useLogout";

const AdminNav = () => {
  const { userData } = useStateContext();
  const logout = useLogout();

  return (
    <nav className="bg-white shadow-md bg-opacity-98 sticky top-0 z-10">
      <div className=" mx-auto px-4">
        <div className="flex justify-between h-16">
          {/* Left side */}
          <div className="flex items-center">
            {/* Logo */}
            <div className="flex-shrink-0">
              <Link
                to={`/admin/${userData.userData.id}`}
                className="block rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
              >
                <img
                  className="h-10 w-auto"
                  src={images.logo}
                  alt="E-Learn, back to the dashboard"
                />
              </Link>
            </div>
          </div>
          {/* Right side */}
          <div className="flex items-center">
            {/* Navbar Links */}

            {/* User profile */}
            <IoMdNotificationsOutline className="ml-4 text-[25px] text-[#404040] cursor-pointer" />
            <div className="ml-4">
              <UserMenu user={userData.userData} role={userData?.role}>
                <button
                  type="button"
                  role="menuitem"
                  onClick={logout}
                  className="w-full text-left px-4 py-2 text-sm text-red-700 hover:bg-gray-100"
                >
                  Log out
                </button>
              </UserMenu>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default AdminNav;
