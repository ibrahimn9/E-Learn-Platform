import { useTranslation } from "react-i18next";
import images from "../../constants/images";
import PercentageCircle from "../../components/PercentageCircle";
import BarChart from "../../components/BarChart";
import ActivityChart from "../../components/dashboard/ActivityChart";
import StatCard from "../../components/dashboard/StatCard";
import QueryState from "../../components/ui/QueryState";
import { useStats } from "../../queries";

/** Videos still being converted or that failed, next to the ready ones. */
const videoHint = (t, { processing, failed }) =>
  [
    processing && t("{{number}} processing", { number: processing }),
    failed && t("{{number}} failed", { number: failed }),
  ]
    .filter(Boolean)
    .join(", ") || undefined;

/** Platform figures, all counted by the server (GET /stats). */
const Dashboard = () => {
  const { t } = useTranslation();
  const stats = useStats();

  return (
    <div className="bg-page">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-primary mb-8">{t("Dashboard")}</h1>
        <QueryState query={stats} errorText={t("The figures could not be loaded.")}>
          {({ accounts, content, classes, activity }) => {
            const total = accounts.students + accounts.teachers + accounts.admins;
            const activated = total > 0 ? ((total - accounts.pending) * 100) / total : 0;
            return (
              <>
                <section aria-labelledby="accounts-heading">
                  <h2 id="accounts-heading" className="sr-only">
                    {t("Accounts")}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard
                      label={t("Students")}
                      value={accounts.students}
                      icon={images.studentIcon}
                    />
                    <StatCard
                      label={t("Teachers")}
                      value={accounts.teachers}
                      icon={images.teacherIcon}
                    />
                    <StatCard
                      label={t("Modules")}
                      value={content.modules}
                      hint={[
                        t("{{count}} classes", { count: content.classes }),
                        t("{{count}} cohorts", { count: content.cohorts }),
                      ].join(", ")}
                      icon={images.courseIcon}
                    />
                    <StatCard
                      label={t("Accounts not activated")}
                      value={accounts.pending}
                      hint={t("Waiting for the first sign-in")}
                    />
                  </div>
                </section>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mt-8">
                  <BarChart classes={classes} className="lg:col-span-3" />
                  <div className="bg-surface p-4 rounded-lg shadow-md flex flex-col items-center">
                    <p className="self-start text-primary font-semibold">
                      {t("Activated accounts")}
                    </p>
                    <div className="my-auto py-6">
                      <PercentageCircle
                        circleSize={120}
                        percent={Math.round(activated)}
                        duration={1000}
                        offset={100}
                        fontColor="rgba(0,0,0,.5)"
                        circleColor="#2E86FB"
                        circleInnerColor="#DEEBFF"
                        circleThickness={140}
                      />
                    </div>
                    <p className="text-gray text-sm">
                      {t("{{active}} of {{total}} accounts", {
                        active: total - accounts.pending,
                        total,
                      })}
                    </p>
                  </div>
                </div>

                <section className="mt-8" aria-labelledby="content-heading">
                  <h2 id="content-heading" className="text-xl font-semibold text-primary mb-4">
                    {t("Course content")}
                  </h2>
                  <div className="grid grid-cols-2 lg:grid-cols-6 gap-6">
                    <StatCard label={t("Chapters")} value={content.chapters} />
                    <StatCard label={t("Documents")} value={content.documents} />
                    <StatCard
                      label={t("Videos")}
                      value={content.videos.ready}
                      hint={videoHint(t, content.videos)}
                    />
                    <StatCard label={t("Resources")} value={content.resources} />
                    <StatCard label={t("Quizzes")} value={content.quizzes} />
                    <StatCard label={t("Assignments")} value={content.assignments} />
                  </div>
                </section>

                <ActivityChart activity={activity} className="mt-8" />
              </>
            );
          }}
        </QueryState>
      </div>
    </div>
  );
};

export default Dashboard;
