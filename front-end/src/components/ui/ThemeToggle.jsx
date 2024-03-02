import { MdDarkMode, MdLightMode } from "react-icons/md";
import { useTranslation } from "react-i18next";
import useTheme from "../../hooks/useTheme";

/** A sun or a moon: switches between the light and the dark theme. */
const ThemeToggle = ({ className = "" }) => {
  const { t } = useTranslation();
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? t("Switch to the light theme") : t("Switch to the dark theme")}
      title={dark ? t("Light theme") : t("Dark theme")}
      className={`p-2 text-2xl text-primary rounded-full hover:bg-page focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState ${className}`}
    >
      {dark ? <MdLightMode aria-hidden="true" /> : <MdDarkMode aria-hidden="true" />}
    </button>
  );
};

export default ThemeToggle;
