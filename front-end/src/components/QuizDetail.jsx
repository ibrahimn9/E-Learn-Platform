import { useTranslation } from "react-i18next";
import { useCallback, useEffect, useRef, useState } from "react";
import { IoClose } from "react-icons/io5";
import { useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { keys, useMyResults } from "../queries";
import question from "../services/question";
import result from "../services/result";
import { errorMessage } from "../utils/apiError";
import { formatTime } from "../utils/format";
import { notifyError, notifySuccess } from "../utils/notify";
import QuizReviewModal from "./quiz/QuizReviewModal";
import { formatDateTime } from "../utils/datetime";

/** One question, answered the way its type asks: ticks, one choice, or a typed answer. */
const AnswerField = ({ question, chosen = [], text = "", onToggle, onPick, onType }) => {
  const { t } = useTranslation();
  if (question.type === "short_answer") {
    return (
      <label className="block mt-2">
        <span className="sr-only">{t("Your answer")}</span>
        <input
          type="text"
          value={text}
          maxLength={1000}
          onChange={(event) => onType(event.target.value)}
          placeholder={t("Your answer")}
          className="w-full md:w-[80%] border border-gray4 rounded-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blueState"
        />
      </label>
    );
  }
  const single = question.type === "single" || question.type === "true_false";
  return question.options.map((option, index) => {
    const optionId = question.optionsIds[index];
    const checked = chosen.includes(optionId);
    return (
      <label
        key={optionId}
        className={`w-full md:w-[80%] border rounded-md py-2 px-3 mt-2 flex items-center gap-3 cursor-pointer ${
          checked ? "border-blueState bg-page" : "border-gray4"
        }`}
      >
        <input
          type={single ? "radio" : "checkbox"}
          name={`question-${question.id}`}
          checked={checked}
          onChange={() => (single ? onPick(optionId) : onToggle(optionId))}
          className="h-4 w-4 accent-blueState"
        />
        <span className="text-darkGray">{question.type === "true_false" ? t(option) : option}</span>
      </label>
    );
  });
};

const QuizDetail = ({ quiz = [] }) => {
  const { t } = useTranslation();
  const { moduleId } = useParams();

  // results of this student in the module
  const queryClient = useQueryClient();
  const studentResults = useMyResults(moduleId).data ?? [];

  const resultOf = (quizId) => studentResults?.find((r) => Number(r.quizId) === Number(quizId));

  // the open attempt
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [questionsData, setQuestionsData] = useState(null);
  const [answers, setAnswers] = useState({});
  // typed answers of short-answer questions
  const [texts, setTexts] = useState({});
  const [reviewing, setReviewing] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");
  const submittedRef = useRef(false);

  const closeQuiz = () => {
    setActiveQuiz(null);
    setQuestionsData(null);
    setTimeLeft(null);
    setModalError("");
  };

  const openQuiz = async (selected) => {
    try {
      // the server starts (or resumes) the attempt and says how long is left
      const res = await question.getQuestionsByQuizStudent(selected.id);
      submittedRef.current = false;
      setAnswers({});
      setTexts({});
      setQuestionsData(res.data.data);
      setTimeLeft(res.data.data.secondsLeft ?? null);
      setActiveQuiz(selected);
    } catch (error) {
      notifyError(error, "This quiz cannot be opened");
    }
  };

  // countdown, cleared when the modal closes or the component unmounts
  const counting = activeQuiz !== null && timeLeft !== null;
  useEffect(() => {
    if (!counting) return undefined;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [counting]);

  const toggleAnswer = (questionId, optionId) => {
    setAnswers((prev) => {
      const current = prev[questionId] || [];
      return {
        ...prev,
        [questionId]: current.includes(optionId)
          ? current.filter((id) => id !== optionId)
          : [...current, optionId],
      };
    });
  };

  const pickAnswer = (questionId, optionId) =>
    setAnswers((prev) => ({ ...prev, [questionId]: [optionId] }));

  const typeAnswer = (questionId, text) => setTexts((prev) => ({ ...prev, [questionId]: text }));

  const submitQuiz = useCallback(async () => {
    if (!activeQuiz || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setModalError("");
    const responses = [
      ...Object.keys(answers).map((questionId) => ({
        questionId,
        userOptions: answers[questionId],
      })),
      ...Object.keys(texts)
        .filter((questionId) => texts[questionId].trim())
        .map((questionId) => ({ questionId, answer: texts[questionId].trim() })),
    ];
    try {
      const res = await result.submitResult({ quizId: activeQuiz.id, responses });
      closeQuiz();
      notifySuccess(res.data.message);
      queryClient.invalidateQueries({ queryKey: keys.myResults(moduleId) });
    } catch (error) {
      // keep the answers on screen so the student can try again
      submittedRef.current = false;
      setModalError(errorMessage(error, "Your answers could not be submitted, please retry"));
    } finally {
      setSubmitting(false);
    }
  }, [activeQuiz, answers, texts, moduleId, queryClient]);

  // time is up: send what was answered, once
  useEffect(() => {
    if (activeQuiz && timeLeft === 0) submitQuiz();
  }, [activeQuiz, timeLeft, submitQuiz]);

  // Escape closes the modal (the attempt keeps running on the server)
  useEffect(() => {
    if (!activeQuiz) return undefined;
    const onKey = (e) => e.key === "Escape" && !submitting && closeQuiz();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [activeQuiz, submitting]);

  return (
    <div className="mt-12 w-full">
      {!quiz.length && <p className="ms-2 text-gray">{t("No quiz in this module yet.")}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ms-2">
        {quiz.map((item) => {
          const done = resultOf(item.id);
          return (
            <div
              key={item.id}
              className="p-4 bg-surface rounded-md shadow-md flex flex-col justify-between"
            >
              <p className="pt-2 font-medium text-xl">{item.quizName}</p>
              <div className="py-2">
                <p className="text-gray text-sm">
                  {t("Status:")}{" "}
                  {done ? (
                    <span className="text-green-700 dark:text-green-300">{t("Completed")}</span>
                  ) : (
                    <span className="text-red-700 dark:text-red-300">{t("Not completed")}</span>
                  )}
                </p>
                <div className="flex w-full items-center justify-between">
                  <p className="text-red-700 dark:text-red-300 text-sm">
                    {t("Deadline: {{date}}", {
                      date: item.timeEnd ? formatDateTime(item.timeEnd) : t("none"),
                    })}
                  </p>
                  <p className="text-gray text-sm">
                    {item.duration
                      ? t("Duration: {{minutes}} min", { minutes: Math.floor(item.duration) })
                      : t("Duration: unlimited")}
                  </p>
                </div>
              </div>
              <div className="pt-2 space-y-2">
                {done && (
                  <p className="w-full text-center text-sm py-2 rounded-md bg-green-50 dark:bg-green-950/40 text-green-800 dark:text-green-200 font-medium">
                    {t("Score: {{score}}", { score: done.score })}
                  </p>
                )}
                {item.reviewAvailable === 1 || item.reviewAvailable === true ? (
                  <button
                    type="button"
                    onClick={() => setReviewing(item)}
                    className="w-full text-sm py-2 border border-blueState text-link rounded-md font-medium hover:bg-page"
                  >
                    {t("Review the answers")}
                    <span className="sr-only"> {t("of {{name}}", { name: item.quizName })}</span>
                  </button>
                ) : null}
                {!done && !(item.reviewAvailable === 1 || item.reviewAvailable === true) && (
                  <button
                    type="button"
                    onClick={() => openQuiz(item)}
                    className="w-full flex justify-center items-center text-sm py-2 border bg-blueState border-blueState text-white rounded-md font-medium hover:opacity-[0.8]"
                  >
                    {item.startedAt ? t("Resume") : t("Start")}
                  </button>
                )}
                {done &&
                  !item.reviewAvailable &&
                  item.timeEnd &&
                  item.reviewAfterDeadline !== 0 && (
                    <p className="text-center text-xs text-gray">
                      {t("Answers can be reviewed after the deadline.")}
                    </p>
                  )}
              </div>
            </div>
          );
        })}
      </div>

      {reviewing && (
        <QuizReviewModal
          quizId={reviewing.id}
          quizName={reviewing.quizName}
          onClose={() => setReviewing(null)}
        />
      )}

      {activeQuiz && (
        <div
          className="fixed top-0 start-0 w-full h-full flex items-center justify-center bg-[#00194F80] z-[100]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quiz-title"
        >
          <div className="relative bg-surface p-8 rounded-md w-[90%] md:w-[70%] max-h-[80%] overflow-y-auto">
            <button
              type="button"
              onClick={closeQuiz}
              disabled={submitting}
              className="absolute top-4 end-4 text-2xl text-gray hover:text-darkGray"
              aria-label={t("Close the quiz (the timer keeps running)")}
              title={t("Close (the timer keeps running)")}
            >
              <IoClose />
            </button>
            <h2 id="quiz-title" className="text-2xl font-bold text-primary mb-4">
              {activeQuiz.quizName}
            </h2>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-darkGray text-lg font-medium">
                {t("Total score: {{score}}", { score: questionsData?.scoreTotal })}
              </h4>
              {timeLeft !== null && (
                <h4
                  className={`text-lg font-medium ${
                    timeLeft <= 60 ? "text-red-700 dark:text-red-300" : "text-darkGray"
                  }`}
                  aria-live="polite"
                >
                  {t("Time left: {{time}}", { time: formatTime(timeLeft) })}
                </h4>
              )}
            </div>

            <div className="px-4 mt-8">
              {questionsData?.questions.map((q, index) => (
                <fieldset key={q.id} className="mt-4">
                  <legend className="text-darkGray text-md font-medium">
                    {t("Q{{number}}.", { number: index + 1 })} {q.questionText}
                  </legend>
                  {q.type === "multiple" || !q.type ? (
                    <p className="text-xs text-gray mt-1">{t("Tick every right answer.")}</p>
                  ) : null}
                  <AnswerField
                    question={q}
                    chosen={answers[q.id]}
                    text={texts[q.id]}
                    onToggle={(optionId) => toggleAnswer(q.id, optionId)}
                    onPick={(optionId) => pickAnswer(q.id, optionId)}
                    onType={(text) => typeAnswer(q.id, text)}
                  />
                </fieldset>
              ))}
            </div>
            {modalError && (
              <p
                role="alert"
                className="mt-6 px-4 py-2 rounded-md bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-200"
              >
                {modalError}
              </p>
            )}
            <div className="flex items-center justify-start">
              <button
                type="button"
                onClick={submitQuiz}
                disabled={submitting}
                className="text-sm py-2 px-6 mt-6 border bg-blueState border-blueState text-white rounded-md font-medium hover:opacity-[0.8] disabled:opacity-50"
              >
                {submitting ? t("Sending...") : t("Send Answers")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizDetail;
