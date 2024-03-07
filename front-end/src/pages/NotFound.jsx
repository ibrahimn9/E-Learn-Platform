import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import images from "../constants/images";
import { useStateContext } from "../context/StateContext";
import { homePath } from "../utils/home";

/** 404: no route matches the address. */
const NotFound = () => {
  const { t } = useTranslation();
  const { userData } = useStateContext();
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-page px-4 text-center">
      <img
        src={images.logo}
        alt="E-Learn"
        className="h-[60px] w-auto mb-8 dark:brightness-0 dark:invert"
      />
      <p className="text-6xl font-bold text-primary">404</p>
      <h1 className="mt-4 text-2xl font-semibold text-primary">{t("This page does not exist")}</h1>
      <p className="mt-2 text-gray">
        {t("The link may be broken, or the page may have been removed.")}
      </p>
      <Link
        to={homePath(userData)}
        className="mt-8 py-2 px-6 rounded-md bg-blueState text-white font-medium hover:opacity-[0.8]"
      >
        {t("Back to my home page")}
      </Link>
    </main>
  );
};

export default NotFound;
