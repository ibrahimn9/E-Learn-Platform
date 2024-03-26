import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useMyAssignments } from "../../queries";
import QueryState, { EmptyState } from "../../components/ui/QueryState";
import useCurrentUser from "../../hooks/useCurrentUser";
import { gradeLabel } from "../../forms/schemas";
import { formatDateTime } from "../../utils/datetime";

/** Status label of one assignment for the student, in the language on screen. */
const statusOf = (item, t) => {
  const grade = gradeLabel({ grade: item.grade, maxGrade: item.maxGrade, status: item.evaluation });
  if (grade)
    return {
      label: t("Graded: {{grade}}", { grade: t(grade) }),
      tone: "text-green-700 dark:text-green-300",
    };
  if (item.submitted) return { label: t("Submitted"), tone: "text-link" };
  if (item.deadlinePassed) return { label: t("Missed"), tone: "text-red-700 dark:text-red-300" };
  return { label: t("To do"), tone: "text-orange-600" };
};

const Assignments = () => {
  const { t } = useTranslation();
  const { user } = useCurrentUser();
  const id = user?.id;
  const assignmentsQuery = useMyAssignments();

  return (
    <>
      <div className="py-6">
        <h1 className="text-2xl font-bold text-primary mb-6">{t("My assignments")}</h1>
        <QueryState
          query={assignmentsQuery}
          errorText={t("Assignments could not be loaded.")}
          empty={
            <EmptyState
              title={t("You have no assignment yet")}
              hint={t("Assignments published by your teachers will be listed here.")}
            />
          }
        >
          {(items) => (
            <div className="bg-surface rounded-md shadow-sm overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="text-gray border-b border-gray4">
                  <tr>
                    <th className="p-3">{t("Assignment")}</th>
                    <th className="p-3">{t("Module")}</th>
                    <th className="p-3">{t("Deadline")}</th>
                    <th className="p-3">{t("Status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const status = statusOf(item, t);
                    return (
                      <tr key={item.id} className="border-b border-gray4 last:border-0">
                        <td className="p-3">
                          <p className="font-medium text-primary">{item.name}</p>
                          {item.description && <p className="text-gray">{item.description}</p>}
                          {item.feedback && (
                            <p className="mt-1 text-primary whitespace-pre-line">
                              <span className="font-medium">{t("Feedback:")} </span>
                              {item.feedback}
                            </p>
                          )}
                        </td>
                        <td className="p-3">
                          <Link
                            to={`/student/${id}/modules/${item.moduleId}/assignments`}
                            className="text-link hover:underline"
                          >
                            {item.moduleName}
                          </Link>
                        </td>
                        <td className="p-3">
                          {item.timeEnd ? formatDateTime(item.timeEnd) : t("No deadline")}
                        </td>
                        <td className={`p-3 font-medium ${status.tone}`}>{status.label}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </QueryState>
      </div>
    </>
  );
};

export default Assignments;
