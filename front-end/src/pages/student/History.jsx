import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { MdQuiz, MdWorkHistory } from "react-icons/md";
import { useStudentHistory } from "../../queries";
import QueryState, { EmptyState } from "../../components/ui/QueryState";
import useCurrentUser from "../../hooks/useCurrentUser";
import { gradeLabel } from "../../forms/schemas";
import { formatDate, formatDateTime } from "../../utils/datetime";

const monthOf = (date) => formatDate(date, { month: "long", year: "numeric" });

/** The items grouped by month, in the order they come (newest first). */
const byMonth = (items) => {
  const groups = [];
  for (const item of items) {
    const month = monthOf(item.date);
    const last = groups[groups.length - 1];
    if (last?.month === month) last.items.push(item);
    else groups.push({ month, items: [item] });
  }
  return groups;
};

/** Mean of the values as a share of their maximum, in percent; null without any. */
const meanPercent = (pairs) => {
  const valid = pairs.filter(([value, max]) => value !== null && value !== undefined && max > 0);
  if (!valid.length) return null;
  return Math.round(
    (valid.reduce((sum, [value, max]) => sum + value / max, 0) / valid.length) * 100
  );
};

const Summary = ({ label, value, detail }) => (
  <div className="rounded-md bg-surface p-4 shadow-sm">
    <p className="text-sm text-gray">{label}</p>
    <p className="text-2xl font-bold text-primary">{value}</p>
    {detail && <p className="text-sm text-gray">{detail}</p>}
  </div>
);

/** One quiz or piece of work in the timeline. */
const Entry = ({ item, studentId }) => {
  const { t } = useTranslation();
  const isQuiz = item.type === "quiz";
  const Icon = isQuiz ? MdQuiz : MdWorkHistory;
  const mark = isQuiz ? `${item.score} / ${item.total}` : t(gradeLabel(item) || "Not graded yet");
  const tab = isQuiz ? "quiz" : "assignments";
  return (
    <li className="flex gap-4 rounded-md bg-surface p-4 shadow-sm">
      <Icon className="mt-1 shrink-0 text-2xl text-link" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium text-primary">
            <span className="sr-only">{isQuiz ? t("Quiz:") : t("Assignment:")} </span>
            {item.name}
          </h3>
          <span
            className={`font-medium ${
              !isQuiz && item.grade == null && !item.status
                ? "text-gray"
                : "text-green-700 dark:text-green-300"
            }`}
          >
            {mark}
          </span>
        </div>
        <p className="text-sm text-gray">
          {isQuiz ? t("Quiz taken on") : t("Handed in on")}{" "}
          <time dateTime={item.date}>{formatDateTime(item.date)}</time> ·{" "}
          <Link
            to={`/student/${studentId}/modules/${item.moduleId}/${tab}`}
            className="text-link hover:underline"
          >
            {item.moduleName}
          </Link>
        </p>
        {item.feedback && (
          <p className="mt-2 whitespace-pre-line border-s-4 border-blueState bg-gray5 px-3 py-2 text-primary">
            {item.feedback}
          </p>
        )}
      </div>
    </li>
  );
};

/** Student: everything they handed in, newest first, with their marks. */
const History = () => {
  const { t } = useTranslation();
  const { user } = useCurrentUser();
  const historyQuery = useStudentHistory(user?.id);

  return (
    <div className="py-6">
      <h1 className="mb-6 text-2xl font-bold text-primary">{t("History")}</h1>
      <QueryState
        query={historyQuery}
        errorText={t("Your history could not be loaded.")}
        empty={
          <EmptyState
            title={t("Nothing here yet")}
            hint={t(
              "The quizzes you take and the work you hand in will be listed here, with their marks."
            )}
          />
        }
      >
        {(items) => {
          const quizzes = items.filter((item) => item.type === "quiz");
          const work = items.filter((item) => item.type === "assignment");
          const graded = work.filter((item) => item.grade !== null && item.grade !== undefined);
          const quizMean = meanPercent(quizzes.map((item) => [item.score, item.total]));
          const gradeMean = meanPercent(graded.map((item) => [item.grade, item.maxGrade]));
          return (
            <>
              <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Summary
                  label={t("Quizzes taken")}
                  value={quizzes.length}
                  detail={
                    quizMean === null
                      ? null
                      : t("{{percent}}% of the points on average", { percent: quizMean })
                  }
                />
                <Summary
                  label={t("Work handed in")}
                  value={work.length}
                  detail={
                    graded.length
                      ? t("{{graded}} graded, {{percent}}% of the maximum on average", {
                          graded: graded.length,
                          percent: gradeMean,
                        })
                      : t("None graded yet")
                  }
                />
              </div>
              {byMonth(items).map((group) => (
                <section key={group.month} className="mb-6">
                  <h2 className="mb-3 text-lg font-medium text-primary">{group.month}</h2>
                  <ul className="space-y-3">
                    {group.items.map((item) => (
                      <Entry key={`${item.type}-${item.id}`} item={item} studentId={user?.id} />
                    ))}
                  </ul>
                </section>
              ))}
            </>
          );
        }}
      </QueryState>
    </div>
  );
};

export default History;
