import { useTranslation } from "react-i18next";

/** Full-screen placeholder while the session is checked or a part of the app downloads. */
const PageLoader = () => {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen flex items-center justify-center bg-page" role="status">
      <p className="text-gray">{t("Loading...")}</p>
    </div>
  );
};

export default PageLoader;
