import React, { useCallback, useEffect, useRef, useState } from "react";
import { IoCheckbox, IoClose } from "react-icons/io5";
import { MdOutlineCheckBoxOutlineBlank } from "react-icons/md";
import { useParams } from "react-router-dom";
import question from "../services/question";
import result from "../services/result";

/** 0 -> "00:00", 303 -> "05:03", 3723 -> "1:02:03" */
export const formatTime = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return hours ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
};

const errorMessage = (error, fallback) => error.response?.data?.message || fallback;

const QuizDetail = ({ quiz = [] }) => {
  const { moduleId } = useParams();

  // results of this student in the module
  const [studentResults, setStudentResults] = useState([]);
  const fetchStudentResults = useCallback(async () => {
    try {
      const res = await result.getUserResults(moduleId);
      setStudentResults(res.data);
    } catch {
      setStudentResults([]);
    }
  }, [moduleId]);

  useEffect(() => {
    fetchStudentResults();
  }, [fetchStudentResults]);

  const resultOf = (quizId) => studentResults?.find((r) => r.QuizId == quizId);

  // the open attempt
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [questionsData, setQuestionsData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");
  const [notice, setNotice] = useState(null); // { type: "success" | "error", text }
  const submittedRef = useRef(false);

  const closeQuiz = () => {
    setActiveQuiz(null);
    setQuestionsData(null);
    setTimeLeft(null);
    setModalError("");
  };

  const openQuiz = async (selected) => {
    setNotice(null);
    try {
      // the server starts (or resumes) the attempt and says how long is left
      const res = await question.getQuestionsByQuizStudent(selected.id);
      submittedRef.current = false;
      setAnswers({});
      setQuestionsData(res.data);
      setTimeLeft(res.data.secondsLeft ?? null);
      setActiveQuiz(selected);
    } catch (error) {
      setNotice({ type: "error", text: errorMessage(error, "This quiz cannot be opened") });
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

  const submitQuiz = useCallback(async () => {
    if (!activeQuiz || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setModalError("");
    const responses = Object.keys(answers).map((questionId) => ({
      questionId,
      userOptions: answers[questionId],
    }));
    try {
      const res = await result.submitResult({ quizId: activeQuiz.id, responses });
      closeQuiz();
      setNotice({ type: "success", text: res.data.msg });
      fetchStudentResults();
    } catch (error) {
      // keep the answers on screen so the student can try again
      submittedRef.current = false;
      setModalError(errorMessage(error, "Your answers could not be submitted, please retry"));
    } finally {
      setSubmitting(false);
    }
  }, [activeQuiz, answers, fetchStudentResults]);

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
      {notice && (
        <p
          role={notice.type === "error" ? "alert" : "status"}
          className={`mb-6 ml-2 px-4 py-2 rounded-md ${
            notice.type === "error" ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"
          }`}
        >
          {notice.text}
        </p>
      )}
      {!quiz.length && <p className="ml-2 text-gray">No quiz in this module yet.</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ml-2">
        {quiz.map((item) => {
          const done = resultOf(item.id);
          return (
            <div
              key={item.id}
              className="p-4 bg-white rounded-md shadow-md flex flex-col justify-between"
            >
              <p className="pt-2 font-medium text-xl">{item.quizName}</p>
              <div className="py-2">
                <p className="text-gray text-sm">
                  Status:{" "}
                  {done ? (
                    <span className="text-green-700">Completed</span>
                  ) : (
                    <span className="text-red-700">Not completed</span>
                  )}
                </p>
                <div className="flex w-full items-center justify-between">
                  <p className="text-red-700 text-sm">
                    Deadline: {item.timeEnd ? new Date(item.timeEnd).toLocaleString() : "none"}
                  </p>
                  <p className="text-gray text-sm">
                    Duration: {item.duration ? `${Math.floor(item.duration)} min` : "unlimited"}
                  </p>
                </div>
              </div>
              <div className="pt-2">
                {done ? (
                  <p className="w-full text-center text-sm py-2 rounded-md bg-green-50 text-green-800 font-medium">
                    Score: {done.score}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => openQuiz(item)}
                    className="w-full flex justify-center items-center text-sm py-2 border bg-blueState border-blueState text-white rounded-md font-medium hover:opacity-[0.8]"
                  >
                    {item.startedAt ? "Resume" : "Start"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {activeQuiz && (
        <div
          className="fixed top-0 left-0 w-full h-full flex items-center justify-center bg-[#00194F80] z-[100]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quiz-title"
        >
          <div className="relative bg-white p-8 rounded-md w-[90%] md:w-[70%] max-h-[80%] overflow-y-auto">
            <button
              type="button"
              onClick={closeQuiz}
              disabled={submitting}
              className="absolute top-4 right-4 text-2xl text-gray hover:text-darkGray"
              aria-label="Close the quiz (the timer keeps running)"
              title="Close (the timer keeps running)"
            >
              <IoClose />
            </button>
            <h2 id="quiz-title" className="text-2xl font-bold text-primary mb-4">
              {activeQuiz.quizName}
            </h2>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-darkGray text-lg font-medium">
                Total score: {questionsData?.scoreTotal}
              </h4>
              {timeLeft !== null && (
                <h4
                  className={`text-lg font-medium ${timeLeft <= 60 ? "text-red-700" : "text-darkGray"}`}
                  aria-live="polite"
                >
                  Time left: {formatTime(timeLeft)}
                </h4>
              )}
            </div>

            <div className="px-4 mt-8">
              {questionsData?.questions.map((q, index) => (
                <fieldset key={q.id} className="mt-4">
                  <legend className="text-darkGray text-md font-medium">
                    Q{index + 1}. {q.questionText}
                  </legend>
                  {q.options.map((option, optionIndex) => {
                    const optionId = q.optionsIds[optionIndex];
                    const checked = answers[q.id]?.includes(optionId);
                    return (
                      <button
                        type="button"
                        key={optionId}
                        role="checkbox"
                        aria-checked={!!checked}
                        onClick={() => toggleAnswer(q.id, optionId)}
                        className="w-[80%] border border-gray4 rounded-md py-2 px-2 mt-2 flex items-center gap-2 text-left"
                      >
                        {checked ? (
                          <IoCheckbox className="text-[24px] text-blueState" />
                        ) : (
                          <MdOutlineCheckBoxOutlineBlank className="text-[24px] text-gray4" />
                        )}
                        <span className="text-darkGray">{option}</span>
                      </button>
                    );
                  })}
                </fieldset>
              ))}
            </div>
            {modalError && (
              <p role="alert" className="mt-6 px-4 py-2 rounded-md bg-red-100 text-red-800">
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
                {submitting ? "Sending..." : "Send Answers"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizDetail;
