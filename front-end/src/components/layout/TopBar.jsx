import { Link } from "react-router-dom";
import { HiMenuAlt2 } from "react-icons/hi";
import { useTranslation } from "react-i18next";
import UserMenu from "../UserMenu";
import NotificationBell from "./NotificationBell";
import TopSearch from "./TopSearch";
import ThemeToggle from "../ui/ThemeToggle";
import LanguageSelect from "../ui/LanguageSelect";
import { NOTIFIED_ROLES } from "./navigation";
import useLogout from "../../hooks/useLogout";
import { displayName } from "../../utils/user";

/**
 * The bar above every page: the menu button (small screens), a greeting,
 * the search box, the language and theme switches, the notifications (students) and the
 * user menu.
 */
const TopBar = ({ user, role, menuId, menuOpen, onOpenMenu }) => {
  const { t } = useTranslation();
  const logOut = useLogout();
  return (
    <header className="sticky top-0 z-10 bg-surface border-b border-gray4">
      <div className="px-2 md:px-6 flex justify-between items-center h-16 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label={t("Open the menu")}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            className="sm:hidden p-2 text-2xl text-primary rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
          >
            <HiMenuAlt2 aria-hidden="true" />
          </button>
          <p className="hidden sm:block text-gray font-medium text-sm truncate">
            {t("Welcome back, {{name}}", { name: displayName(user) })}
          </p>
        </div>
        <div className="flex items-center gap-1 sm:gap-3">
          <TopSearch role={role} userId={user?.id} />
          <LanguageSelect className="hidden sm:flex" />
          <ThemeToggle />
          {NOTIFIED_ROLES.includes(role) && <NotificationBell user={user} role={role} />}
          <UserMenu user={user} role={role}>
            <Link
              to={`/${role}/${user?.id}/profile`}
              role="menuitem"
              className="block px-4 py-2 text-sm text-primary hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              {t("My profile")}
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => logOut()}
              className="w-full text-start px-4 py-2 text-sm text-red-700 dark:text-red-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              {t("Log out")}
            </button>
          </UserMenu>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
