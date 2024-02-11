import React, { useEffect, useRef, useState } from "react";
import { displayName, initials } from "../utils/user";

/** Avatar with the user's name and role, opening a small dropdown. */
const UserMenu = ({ user, role, children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);
  const name = displayName(user);

  // close on outside click and on Escape
  useEffect(() => {
    if (!isOpen) return undefined;
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setIsOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  return (
    <div ref={ref} className="relative flex-shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center text-sm rounded-full focus:outline-none focus:shadow-outline"
        id="user-menu"
        aria-label="User menu"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <div className="h-10 w-10 rounded-full bg-gray4 flex justify-center items-center">
          {initials(name)}
        </div>
        <div className="px-4 py-2 text-sm text-gray-700 text-left">
          <p className="font-semibold">{name}</p>
          <p className="text-xs text-gray-500 capitalize">{role}</p>
        </div>
      </button>
      {isOpen && (
        <div
          className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20"
          role="menu"
          aria-orientation="vertical"
          aria-labelledby="user-menu"
        >
          <div className="px-4 py-2 text-sm text-gray-700">
            <p className="font-semibold">{name}</p>
            <p className="text-xs text-gray-500 capitalize">{role}</p>
          </div>
          {children}
        </div>
      )}
    </div>
  );
};

export default UserMenu;
