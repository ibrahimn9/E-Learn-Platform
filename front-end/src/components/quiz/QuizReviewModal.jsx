import { useTranslation } from "react-i18next";
import { IoCheckmarkCircle, IoCloseCircle } from "react-icons/io5";
import { questionTypeLabel } from "../../forms/schemas";
import { useQuizReview } from "../../queries";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import QueryState from "../ui/QueryState";

/** One option of a reviewed question: ticked or not, right or not. */
const ReviewOption = ({ option, trueFalse }) => {
  const { t } = useTranslation();
  let tone = "border-gray4";
  if (option.isCorrect)
    tone = "border-green-400 dark:border-green-600 bg-green-50 dark:bg-green-950/40";
  else if (option.chosen) tone = "border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40";
  return (
    <li className={`border rounded-md px-3 py-2 flex items-center justify-between gap-3 ${tone}`}>
      <span className="text-darkGray">{trueFalse ? t(option.optionText) : option.optionText}</span>
      <span className="text-sm text-gray whitespace-nowrap">
        {[option.chosen ? t("your answer") : null, option.isCorrect ? t("right answer") : null]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </li>
  );
};

/** The answers given, question by question, next to the right ones. */
export const QuizReview = ({ review }) => {
  const { t } = useTranslation();
  return (
    <>
      <p className="text-darkGray">
        {review.submitted
          ? t("Score: {{score}} of {{total}}", { score: review.score, total: review.total })
          : t("Not taken. The quiz was out of {{total}}.", { total: review.total })}
      </p>
      <ol className="mt-6 space-y-6">
        {review.questions.map((question, index) => (
          <li key={question.id}>
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-darkGray font-medium">
                {index + 1}. {question.questionText}
                <span className="ms-2 text-sm font-normal text-gray">
                  ({t(questionTypeLabel(question.type))})
                </span>
              </h3>
              <p
                className={`flex items-center gap-1 text-sm whitespace-nowrap ${
                  question.isCorrect
                    ? "text-green-700 dark:text-green-300"
                    : "text-red-700 dark:text-red-300"
                }`}
              >
                {question.isCorrect ? (
                  <IoCheckmarkCircle aria-hidden="true" />
                ) : (
                  <IoCloseCircle aria-hidden="true" />
                )}
                {question.isCorrect
                  ? t("Right")
                  : question.answered
                    ? t("Wrong")
                    : t("Not answered")}
                {t(", ")}
                {t("{{points}} of {{note}}", {
                  points: t("{{count}} points", { count: Number(question.points) }),
                  note: question.note,
                })}
              </p>
            </div>
            {question.type === "short_answer" ? (
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-gray">{t("Your answer")}</dt>
                <dd className="text-darkGray">{question.answer || "–"}</dd>
                <dt className="text-gray">{t("Accepted")}</dt>
                <dd className="text-darkGray">{question.acceptedAnswers.join(" · ")}</dd>
              </dl>
            ) : (
              <ul className="mt-2 space-y-2">
                {question.options.map((option) => (
                  <ReviewOption
                    key={option.id}
                    option={option}
                    trueFalse={question.type === "true_false"}
                  />
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </>
  );
};

/**
 * The review of a quiz in a dialog: the student's own (no `studentId`),
 * or a student's answers for their teacher.
 */
const QuizReviewModal = ({ quizId, quizName, studentId, studentName, onClose }) => {
  const { t } = useTranslation();
  const review = useQuizReview(quizId, studentId);
  const name = quizName ?? review.data?.quiz.name ?? t("Quiz");
  return (
    <Modal
      title={
        studentName
          ? t("{{quiz}}: {{student}}'s answers", { quiz: name, student: studentName })
          : t("{{quiz}}: your answers", { quiz: name })
      }
      size="lg"
      onClose={onClose}
      footer={
        <Button variant="ghost" onClick={onClose}>
          {t("Close")}
        </Button>
      }
    >
      <QueryState query={review} errorText={t("The answers could not be loaded.")}>
        {(data) => <QuizReview review={data} />}
      </QueryState>
    </Modal>
  );
};

export default QuizReviewModal;
