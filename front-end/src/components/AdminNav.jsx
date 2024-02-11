import React from "react";
import { IoMdNotificationsOutline } from "react-icons/io";
import images from "../constants/images";
import { useNavigate } from "react-router-dom";
import { useStateContext } from "../context/StateContext";
import UserMenu from "./UserMenu";

const AdminNav = () => {
  const navigate = useNavigate();

  const { userData } = useStateContext();


  return (
    <nav className="bg-white shadow-md bg-opacity-98 sticky top-0 z-10">
      <div className=" mx-auto px-4">
        <div className="flex justify-between h-16">
          {/* Left side */}
          <div className="flex items-center">
            {/* Logo */}
            <div className="flex-shrink-0">
              <img
                onClick={() => navigate(`/admin/${userData.userData.id}`)}
                className="h-10 w-auto cursor-pointer"
                src={images.logo}
                alt="Logo"
              />
            </div>
          </div>
          {/* Right side */}
          <div className="flex items-center">
            {/* Navbar Links */}

            {/* User profile */}
            <IoMdNotificationsOutline className="ml-4 text-[25px] text-[#404040] cursor-pointer" />
            <div className="ml-4">
              <UserMenu user={userData.userData} role={userData?.role} />
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default AdminNav;
