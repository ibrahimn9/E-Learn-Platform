import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Dashboard from "./Dashboard";
import images from "../../constants/images";
import useCurrentUser from "../../hooks/useCurrentUser";

const SECTIONS = [
  {
    path: "manage-teachers",
    title: "Manage teachers",
    hint: "Add them one by one or import a CSV",
  },
  {
    path: "manage-students",
    title: "Manage students",
    hint: "Add them one by one or import a CSV",
  },
  { path: "manage-cohorts", title: "Manage cohorts", hint: "Create groups and assign teachers" },
  {
    path: "manage-modules",
    title: "Manage modules",
    hint: "Create modules, pick editors and teachers",
  },
];

/** Admin dashboard: figures, then a link to each management page. */
const Home = () => {
  const { t } = useTranslation();
  const { user } = useCurrentUser();

  return (
    <>
      <div>
        <Dashboard />
        <section className="max-w-7xl mx-auto mt-10 px-4 py-8" aria-labelledby="manage-heading">
          <h1 id="manage-heading" className="text-3xl font-bold text-primary mb-4">
            {t("Manage Users, Cohorts & Modules")}
          </h1>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full pt-6 border-t-[2px] border-gray5">
            {SECTIONS.map((section) => (
              <li key={section.path}>
                <Link
                  to={`/admin/${user?.id}/${section.path}`}
                  className="h-full bg-surface rounded-md px-6 py-4 border border-line flex gap-6 items-center hover:border-blueState focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
                >
                  <img src={images.addIcon} alt="" />
                  <span>
                    <span className="block text-link font-semibold text-lg">
                      {t(section.title)}
                    </span>
                    <span className="block text-primary text-sm">{t(section.hint)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
};

export default Home;
