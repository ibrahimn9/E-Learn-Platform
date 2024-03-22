import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { TableStatus } from "../../components/ui/QueryState";
import QuizReviewModal from "../../components/quiz/QuizReviewModal";
import { useQuizResults } from "../../queries";

/** Every student's score for a quiz, and the answers each one gave. */
const QuizResults = () => {
  const { t } = useTranslation();
  const { idQuiz } = useParams();
  const resultsQuery = useQuizResults(idQuiz);
  const studentsResults = resultsQuery.data ?? [];
  const [reviewing, setReviewing] = useState(null);

  return (
    <>
      <div className="mt-4">
        <h1 className="text-2xl font-bold text-primary mb-4">{t("Students results")}</h1>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] table-fixed border-collapse border border-transparent shadow-md rounded-md overflow-hidden bg-surface">
            <thead>
              <tr>
                <th className="w-[28%] p-2">{t("Student Name")}</th>
                <th className="w-[28%] p-2">{t("Email Address")}</th>
                <th className="w-[12%] p-2">{t("Group")}</th>
                <th className="w-[12%] p-2">{t("Score")}</th>
                <th className="w-[20%] p-2">{t("Answers")}</th>
              </tr>
            </thead>
            <tbody>
              {studentsResults.map((st) => (
                <tr key={st.studentId}>
                  <td className="p-4">{st.fullName}</td>
                  <td className="p-4">{st.email}</td>
                  <td className="p-4 text-center">{st.groupNumber}</td>
                  <td className="p-4 text-center">{st.score}</td>
                  <td className="p-4 text-center">
                    <button
                      type="button"
                      onClick={() => setReviewing(st)}
                      className="text-link hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState rounded"
                    >
                      {t("See answers")}
                      <span className="sr-only"> {t("of {{name}}", { name: st.fullName })}</span>
                    </button>
                  </td>
                </tr>
              ))}
              <TableStatus
                query={resultsQuery}
                columns={5}
                isEmpty={studentsResults.length === 0}
                emptyText={t("No student has taken this quiz yet.")}
              />
            </tbody>
          </table>
        </div>
      </div>
      {reviewing && (
        <QuizReviewModal
          quizId={idQuiz}
          studentId={reviewing.studentId}
          studentName={reviewing.fullName}
          onClose={() => setReviewing(null)}
        />
      )}
    </>
  );
};

export default QuizResults;
