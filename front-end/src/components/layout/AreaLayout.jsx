import { useEffect, useId, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import useCurrentUser from "../../hooks/useCurrentUser";
import { navigationOf } from "./navigation";
import SideNav from "./SideNav";
import MobileNav from "./MobileNav";
import TopBar from "./TopBar";

/**
 * The frame of the admin, teacher and student areas (a layout route): a
 * "skip to content" link, the navigation (a sidebar from 640px, a drawer
 * behind the menu button below), the top bar, and the page in <main>.
 */
const AreaLayout = () => {
  const { t } = useTranslation();
  const { user, role } = useCurrentUser();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const homeRoute = `/${role}/${user?.id}`;
  const items = navigationOf(role, user?.id);

  // following a link of the drawer closes it
  useEffect(() => setMenuOpen(false), [pathname]);

  // so does a window that grows wide enough for the sidebar
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 640px)");
    const onChange = (event) => event.matches && setMenuOpen(false);
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, []);

  return (
    <div className="min-h-screen bg-page">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-[300] focus:rounded focus:bg-surface focus:px-4 focus:py-2 focus:text-primary focus:shadow"
      >
        {t("Skip to content")}
      </a>
      <aside className="hidden sm:block fixed start-0 top-0 h-screen z-[100] bg-surface p-4 sm:w-[200px] md:w-[260px] border-e border-gray4">
        <SideNav homeRoute={homeRoute} items={items} />
      </aside>
      {menuOpen && (
        <MobileNav
          id={menuId}
          homeRoute={homeRoute}
          items={items}
          onClose={() => setMenuOpen(false)}
        />
      )}
      <div className="sm:ms-[200px] md:ms-[260px]">
        <TopBar
          user={user}
          role={role}
          menuId={menuId}
          menuOpen={menuOpen}
          onOpenMenu={() => setMenuOpen(true)}
        />
        <main id="main-content" tabIndex={-1} className="px-3 md:px-6 pb-10 focus:outline-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AreaLayout;
