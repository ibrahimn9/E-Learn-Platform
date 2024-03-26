import { useTranslation } from "react-i18next";
import images from "../../constants/images";
import { useStudentModules } from "../../queries";
import QueryState, { EmptyState } from "../../components/ui/QueryState";
import { Link } from "react-router-dom";
import useCurrentUser from "../../hooks/useCurrentUser";
import ProgressBar from "../../components/ui/ProgressBar";

const Home = () => {
  const { t } = useTranslation();
  const { user } = useCurrentUser();
  const id = user?.id;

  const modulesQuery = useStudentModules(id);

  return (
    <>
      <div>
        <div className="flex gap-2 mt-6">
          <div className="basis-[70%] flex-grow">
            <h1 className="text-2xl font-bold text-primary mb-4">{t("My Courses")}</h1>

            <QueryState
              query={modulesQuery}
              empty={
                <EmptyState
                  title={t("You are not enrolled in any module yet")}
                  hint={t("Your modules appear here once your cohort is assigned to them.")}
                />
              }
            >
              {(modules) => (
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ms-2">
                  {modules.map((module) => (
                    <li key={module.id}>
                      <Link
                        to={`/student/${id}/modules/${module.id}`}
                        className="block h-full p-4 bg-surface rounded-md shadow-md hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
                      >
                        <img src={images.mooc} className="w-full" alt="" />
                        <span className="block pt-4 pb-2 font-medium text-primary text-center">
                          {module.name}
                        </span>
                        {module.progress?.total > 0 && (
                          <ProgressBar
                            label={
                              module.progress.percent === 100
                                ? t("Completed")
                                : t("{{finished}} of {{total}} finished", {
                                    finished: module.progress.finished,
                                    total: module.progress.total,
                                  })
                            }
                            percent={module.progress.percent}
                          />
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </QueryState>
          </div>
          <div className="hidden lg:block basis-[28%]" />
        </div>
      </div>
    </>
  );
};

export default Home;
