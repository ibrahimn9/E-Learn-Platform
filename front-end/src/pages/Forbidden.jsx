import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import images from "../constants/images";

/** 403: signed in, but this area belongs to another role. */
const Forbidden = ({ home = "/" }) => {
  const { t } = useTranslation();
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-page px-4 text-center">
      <img
        src={images.logo}
        alt="E-Learn"
        className="h-[60px] w-auto mb-8 dark:brightness-0 dark:invert"
      />
      <p className="text-6xl font-bold text-primary">403</p>
      <h1 className="mt-4 text-2xl font-semibold text-primary">
        {t("You do not have access to this page")}
      </h1>
      <p className="mt-2 text-gray">{t("This area is reserved for another role.")}</p>
      <Link
        to={home}
        className="mt-8 py-2 px-6 rounded-md bg-blueState text-white font-medium hover:opacity-[0.8]"
      >
        {t("Back to my home page")}
      </Link>
    </main>
  );
};

export default Forbidden;
