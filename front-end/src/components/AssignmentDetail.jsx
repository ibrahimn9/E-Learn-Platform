import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { keys, useMySubmissions } from "../queries";
import { EmptyState } from "./ui/QueryState";
import { fileUrl } from "../services/http";
import { gradeLabel } from "../forms/schemas";
import SubmitWorkModal from "./student/SubmitWorkModal";
import { formatDate } from "../utils/datetime";

const actionClass =
  "w-full flex justify-center items-center text-sm py-2 border bg-blueState border-blueState text-white rounded-md font-medium hover:opacity-[0.8]";

/** Student: the assignments of a module, with the work handed in and its evaluation. */
const AssignmentDetail = ({ assignments = [] }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const submissions = useMySubmissions().data ?? [];
  const [open, setOpen] = useState(null); // an assignment

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: keys.mySubmissions });
    queryClient.invalidateQueries({ queryKey: keys.myAssignments });
  };

  if (!assignments.length) {
    return <EmptyState title={t("No assignment in this module yet")} />;
  }

  return (
    <div className="mt-12 w-full">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ms-2">
        {assignments.map((assignment) => {
          const submitted = submissions.find((item) => item.assignmentId === assignment.id);
          return (
            <article
              key={assignment.id}
              className="p-4 bg-surface rounded-md shadow-md flex flex-col justify-between min-h-[160px]"
            >
              <h2 className="pt-2 font-medium text-xl">{assignment.name}</h2>
              <div className="py-2 text-gray text-sm">
                <div className="flex justify-between items-center gap-2">
                  <p>{t("Deadline: {{date}}", { date: formatDate(assignment.timeEnd) })}</p>
                  <p>
                    {t("Status:")}{" "}
                    {submitted ? (
                      <span className="text-green-700 dark:text-green-300">{t("Handed in")}</span>
                    ) : (
                      <span className="text-red-700 dark:text-red-300">{t("Not handed in")}</span>
                    )}
                  </p>
                </div>
                <p className="mt-1">
                  {t("Grade:")}{" "}
                  {gradeLabel(submitted) ? (
                    <span className="font-medium text-primary">{t(gradeLabel(submitted))}</span>
                  ) : (
                    t("none yet")
                  )}
                </p>
                {submitted?.feedback && (
                  <blockquote className="mt-2 border-s-4 border-blueState bg-gray5 px-3 py-2 text-primary whitespace-pre-line">
                    <span className="block text-xs font-medium text-gray">
                      {t("Feedback from your teacher")}
                    </span>
                    {submitted.feedback}
                  </blockquote>
                )}
              </div>
              {submitted ? (
                <a
                  className={actionClass}
                  href={fileUrl(submitted.submitLink)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("See my work")}
                </a>
              ) : (
                <button type="button" className={actionClass} onClick={() => setOpen(assignment)}>
                  {t("See details")}
                </button>
              )}
            </article>
          );
        })}
      </div>
      {open && (
        <SubmitWorkModal assignment={open} onClose={() => setOpen(null)} onSubmitted={refresh} />
      )}
    </div>
  );
};

export default AssignmentDetail;
