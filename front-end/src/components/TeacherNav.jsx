import React from "react";
import { IoMdNotificationsOutline } from "react-icons/io";
import { useStateContext } from "../context/StateContext";
import UserMenu from "./UserMenu";
import { displayName } from "../utils/user";

const TeacherNav = () => {
  const { userData } = useStateContext();

  return (
    <nav className="sticky bg-white border-b border-gray4 bg-opacity-98 top-[0] z-10">
      <div className="px-2 md:px-6">
        <div className="flex justify-between h-16">
          {/* Left side */}
          <div className="flex items-center gap-4">
            <p className="text-gray font-medium text-sm">
              Welcome back, {displayName(userData.userData)}
            </p>
          </div>
          {/* Right side */}
          <div className="flex items-center gap-4">
            {/* User profile */}
            <IoMdNotificationsOutline className="text-[25px] text-[#404040] cursor-pointer" />
            <UserMenu user={userData.userData} role={userData?.role} />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default TeacherNav;
