import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import StatCard from "../dashboard/StatCard";
import ProgressBar from "../ui/ProgressBar";
import QueryState from "../ui/QueryState";
import { SkeletonCards } from "../ui/Skeleton";
import { useTeacherDashboard } from "../../queries";
import { formatDateTime } from "../../utils/datetime";

const deadline = (value) =>
  formatDateTime(value, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

const listClass = "mt-3 bg-surface rounded-md divide-y divide-gray5";
const rowLink =
  "flex items-center justify-between gap-4 px-4 py-3 hover:bg-page focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState";

/**
 * The teacher's figures: how much work was handed in and the quiz average
 * of each module, the work waiting for a grade and the deadlines coming up.
 */
const TeacherStats = ({ teacherId, base }) => {
  const { t } = useTranslation();
  const percentText = (value) => (value === null ? t("No data yet") : `${value}%`);
  const dashboard = useTeacherDashboard(teacherId);

  return (
    <QueryState
      query={dashboard}
      skeleton={<SkeletonCards />}
      errorText={t("Your figures could not be loaded.")}
    >
      {({ modules, toGrade, upcoming }) => {
        const waiting = toGrade.reduce((sum, item) => sum + item.waiting, 0);
        return (
          <>
            <section aria-labelledby="overview-heading">
              <h2 id="overview-heading" className="sr-only">
                {t("Overview")}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <StatCard label={t("Modules you teach")} value={modules.length} />
                <StatCard
                  label={t("Work to grade")}
                  value={waiting}
                  hint={
                    waiting
                      ? t("in {{count}} assignments", { count: toGrade.length })
                      : t("All caught up")
                  }
                />
                <StatCard label={t("Deadlines in the next 2 weeks")} value={upcoming.length} />
              </div>
            </section>

            {modules.length > 0 && (
              <section className="mt-10" aria-labelledby="modules-heading">
                <h2 id="modules-heading" className="text-gray font-medium">
                  {t("Your modules")}
                </h2>
                <ul className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {modules.map((module) => (
                    <li key={module.id} className="bg-surface rounded-md p-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-primary font-semibold">{module.name}</h3>
                        <Link
                          to={`${base}/gradebook/${module.id}`}
                          className="text-sm text-link hover:underline"
                        >
                          {t("Gradebook")}
                          <span className="sr-only">
                            {" "}
                            {t("of {{name}}", { name: module.name })}
                          </span>
                        </Link>
                      </div>
                      <p className="text-sm text-gray">
                        {[
                          t("{{count}} students", { count: module.students }),
                          t("{{count}} assignments", { count: module.assignments }),
                          t("{{count}} quizzes", { count: module.quizzes }),
                        ].join(" · ")}
                      </p>
                      {module.submissionRate === null ? (
                        <p className="mt-3 text-sm text-gray">{t("Work handed in: no data yet")}</p>
                      ) : (
                        <ProgressBar
                          className="mt-3"
                          percent={module.submissionRate}
                          label={t("Work handed in")}
                        />
                      )}
                      <p className="mt-3 text-sm text-gray flex justify-between">
                        <span>{t("Quiz average")}</span>
                        <span className="font-medium text-primary">
                          {percentText(module.quizAverage)}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
              <section aria-labelledby="to-grade-heading">
                <h2 id="to-grade-heading" className="text-gray font-medium">
                  {t("Waiting for a grade")}
                </h2>
                {toGrade.length === 0 ? (
                  <p className="mt-3 bg-surface rounded-md px-4 py-3 text-gray">
                    {t("Nothing to grade.")}
                  </p>
                ) : (
                  <ul className={listClass}>
                    {toGrade.map((item) => (
                      <li key={item.id}>
                        <Link to={`${base}/assignment-management/${item.id}`} className={rowLink}>
                          <span>
                            <span className="block text-primary">{item.name}</span>
                            <span className="block text-sm text-gray">{item.moduleName}</span>
                          </span>
                          <span className="shrink-0 rounded-full bg-[#FFF4CC] dark:bg-amber-900/40 px-3 py-1 text-sm font-medium text-primary">
                            {t("{{number}} to grade", { number: item.waiting })}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section aria-labelledby="upcoming-heading">
                <h2 id="upcoming-heading" className="text-gray font-medium">
                  {t("Coming up")}
                </h2>
                {upcoming.length === 0 ? (
                  <p className="mt-3 bg-surface rounded-md px-4 py-3 text-gray">
                    {t("No deadline in the next two weeks.")}
                  </p>
                ) : (
                  <ul className={listClass}>
                    {upcoming.map((item) => (
                      <li key={`${item.type}-${item.id}`}>
                        <Link to={`${base}/${item.type}-management/${item.id}`} className={rowLink}>
                          <span>
                            <span className="block text-primary">{item.name}</span>
                            <span className="block text-sm text-gray">
                              {item.type === "quiz" ? t("Quiz") : t("Assignment")} ·{" "}
                              {item.moduleName}
                            </span>
                          </span>
                          <time dateTime={item.timeEnd} className="shrink-0 text-sm text-gray">
                            {deadline(item.timeEnd)}
                          </time>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        );
      }}
    </QueryState>
  );
};

export default TeacherStats;
