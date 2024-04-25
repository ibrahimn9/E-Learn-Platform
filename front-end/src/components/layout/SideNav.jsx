import { Link, useLocation } from "react-router-dom";
import { IoLogOut } from "react-icons/io5";
import { useTranslation } from "react-i18next";
import images from "../../constants/images";
import useLogout from "../../hooks/useLogout";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState";

const itemClass = (isActive) =>
  `py-2 px-6 md:px-[25%] flex items-center rounded-md gap-3 font-medium transition-colors duration-300 hover:bg-blueState hover:text-white ${focusRing} focus-visible:ring-offset-2 ${
    isActive ? "bg-blueState text-white" : "text-darkGray2"
  }`;

/** Pages of the area that belong to no section of the menu. */
const OUTSIDE_SECTIONS = ["profile", "search"];

/**
 * The longest route that prefixes the URL: a page below a section keeps it
 * lit. The profile, below the home route, lights none.
 */
const activeRoute = (items, pathname) => {
  const home = items.find((item) => item.path === "")?.route;
  if (home && OUTSIDE_SECTIONS.some((page) => pathname === `${home}/${page}`)) return undefined;
  return items
    .map((item) => item.route)
    .filter((route) => pathname === route || pathname.startsWith(`${route}/`))
    .sort((a, b) => b.length - a.length)[0];
};

/**
 * The content of the sidebar and of the mobile menu: the logo (back to the
 * dashboard), one link per section and the sign-out button. The current
 * section's link gets aria-current: "page" on its own page, "true" below it.
 *
 * @param {object} props
 * @param {string} props.homeRoute
 * @param {{ name: string, Icon: import("react-icons").IconType, route: string }[]} props.items
 */
const SideNav = ({ homeRoute, items }) => {
  const { t } = useTranslation();
  const logOut = useLogout();
  const { pathname } = useLocation();
  const active = activeRoute(items, pathname);

  return (
    <div className="h-full flex flex-col items-center">
      <Link to={homeRoute} className={`rounded ${focusRing}`}>
        <img
          src={images.logo}
          className="h-[50px] w-auto dark:brightness-0 dark:invert"
          alt={t("E-Learn, back to the dashboard")}
        />
      </Link>
      <nav aria-label={t("Main")} className="mt-[8vh] w-full">
        <ul className="space-y-4">
          {items.map(({ name, Icon, route }) => (
            <li key={route}>
              <Link
                to={route}
                className={itemClass(route === active)}
                aria-current={route !== active ? undefined : route === pathname ? "page" : "true"}
              >
                <Icon aria-hidden="true" className="shrink-0" />
                {t(name)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <button
        type="button"
        onClick={() => logOut()}
        className={`mt-auto mb-[6vh] py-2 px-4 flex items-center justify-center rounded-md gap-3 font-medium text-darkGray2 hover:text-link ${focusRing}`}
      >
        <IoLogOut aria-hidden="true" />
        {t("Log out")}
      </button>
    </div>
  );
};

export default SideNav;
