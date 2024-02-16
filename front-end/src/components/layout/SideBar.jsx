import { Link, useLocation } from "react-router-dom";
import { IoLogOut } from "react-icons/io5";
import images from "../../constants/images";
import useLogout from "../../hooks/useLogout";

const itemClass = (isActive) =>
  `py-2 sm:px-6 md:px-[25%] flex items-center rounded-md gap-3 font-medium transition-colors duration-300 hover:bg-blueState hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState focus-visible:ring-offset-2 ${
    isActive ? "bg-blueState text-white" : "text-darkGray2"
  }`;

/**
 * The left navigation of the teacher and student areas: the logo (back to
 * the dashboard), one link per item and the sign-out button. The current
 * section's link is highlighted: the longest route that prefixes the URL, so
 * a module page under the dashboard keeps "My courses" lit. It gets
 * aria-current "page" on its own page, "true" on a page below it.
 *
 * @param {object} props
 * @param {string} props.homeRoute
 * @param {{ name: string, Icon: import("react-icons").IconType, route: string }[]} props.items
 */
const SideBar = ({ homeRoute, items }) => {
  const logOut = useLogout();
  const { pathname } = useLocation();
  const active = items
    .map((item) => item.route)
    .filter((route) => pathname === route || pathname.startsWith(`${route}/`))
    .sort((a, b) => b.length - a.length)[0];
  return (
    <aside className="hidden sm:flex fixed left-0 top-0 h-screen z-[100] bg-white p-4 sm:w-[200px] md:w-[260px] border-r border-gray4 flex-col items-center">
      <Link
        to={homeRoute}
        className="rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
      >
        <img src={images.logo} className="h-[50px] w-auto" alt="E-Learn, back to the dashboard" />
      </Link>
      <nav aria-label="Main" className="mt-[10vh] w-full">
        <ul className="space-y-5">
          {items.map(({ name, Icon, route }) => (
            <li key={route}>
              <Link
                to={route}
                className={itemClass(route === active)}
                aria-current={route !== active ? undefined : route === pathname ? "page" : "true"}
              >
                <Icon aria-hidden="true" />
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <button
        type="button"
        onClick={() => logOut()}
        className="mt-auto mb-[10vh] py-2 px-4 flex items-center justify-center rounded-md gap-3 font-medium text-darkGray2 hover:text-blueState focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
      >
        <IoLogOut aria-hidden="true" />
        Log out
      </button>
    </aside>
  );
};

export default SideBar;
