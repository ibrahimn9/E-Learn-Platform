import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { IoMdAdd } from "react-icons/io";
import { MdLibraryBooks } from "react-icons/md";
import { MdDelete } from "react-icons/md";
import { IoCheckbox } from "react-icons/io5";
import { MdOutlineCheckBoxOutlineBlank } from "react-icons/md";
import { keys, useQuizQuestions } from "../../queries";
import questionService from "../../services/question";
import { notifyError, notifySuccess } from "../../utils/notify";
import useConfirm from "../../hooks/useConfirm";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import QueryState from "../ui/QueryState";
import QuestionForm from "./QuestionForm";
import QuestionBankPicker from "./QuestionBankPicker";
import { questionTypeLabel } from "../../forms/schemas";

/** The settings of a quiz, as a short sentence in the language on screen. */
const settingsText = (quiz, t) =>
  [
    quiz.shuffleQuestions ? t("questions shuffled") : null,
    quiz.shuffleOptions ? t("options shuffled") : null,
    quiz.reviewAfterDeadline === 0
      ? t("no review after the deadline")
      : t("review after the deadline"),
  ]
    .filter(Boolean)
    .join(t(", "));

/**
 * A quiz's questions with their correct answers; the module editor can
 * write new ones, copy some from the question bank, and delete them.
 */
const QuizQuestionsModal = ({ quiz, canEdit, onClose }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const questionsQuery = useQuizQuestions(quiz.id);
  // "write", "bank" or null: which panel is open above the questions
  const [panel, setPanel] = useState(null);
  const togglePanel = (name) => setPanel((current) => (current === name ? null : name));
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.quizQuestions(quiz.id) });

  const remove = async (question, number) => {
    if (!(await confirm({ title: t("Delete question {{number}}?", { number }) }))) return;
    try {
      const response = await questionService.deleteQuestion(question.id);
      notifySuccess(response.data?.message, "Question deleted");
      refresh();
    } catch (error) {
      notifyError(error, "The question could not be deleted.");
    }
  };

  return (
    <Modal
      title={quiz.quizName}
      size="lg"
      onClose={onClose}
      footer={
        <Button variant="ghost" onClick={onClose}>
          {t("Close")}
        </Button>
      }
    >
      <p className="text-sm text-gray mb-4">
        {t("Settings: {{settings}}.", { settings: settingsText(quiz, t) })}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h3 className="text-darkGray text-lg font-medium">{t("Questions")}</h3>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              onClick={() => togglePanel("bank")}
              aria-expanded={panel === "bank"}
              className="flex items-center gap-1 text-sm"
            >
              <MdLibraryBooks aria-hidden="true" />
              {t("From the question bank")}
            </Button>
            <Button
              onClick={() => togglePanel("write")}
              aria-expanded={panel === "write"}
              className="flex items-center gap-1 text-sm"
            >
              <IoMdAdd aria-hidden="true" />
              {panel === "write" ? t("Hide the form") : t("Add question")}
            </Button>
          </div>
        )}
      </div>
      {panel === "write" && <QuestionForm quizId={quiz.id} onAdded={refresh} />}
      {panel === "bank" && <QuestionBankPicker quiz={quiz} onImported={refresh} />}
      <QueryState
        query={questionsQuery}
        isEmpty={(data) => !data.questions.length}
        empty={<p className="mt-6 text-gray">{t("This quiz has no question yet.")}</p>}
      >
        {(data) => (
          <ol className="mt-6 space-y-6">
            {data.questions.map((question, index) => (
              <li key={question.id}>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-darkGray font-medium">
                    {index + 1}. {question.questionText}
                    <span className="ms-2 text-sm font-normal text-gray">
                      ({t(questionTypeLabel(question.type))},{" "}
                      {t("{{count}} points", { count: Number(question.note) })})
                    </span>
                  </h4>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => remove(question, index + 1)}
                      aria-label={t("Delete question {{number}}", { number: index + 1 })}
                      className="text-xl text-darkGray hover:text-red-700 dark:hover:text-red-300"
                    >
                      <MdDelete aria-hidden="true" />
                    </button>
                  )}
                </div>
                {question.type === "short_answer" ? (
                  <p className="text-darkGray">
                    <span className="text-gray">{t("Accepted answers:")} </span>
                    {question.options.map((option) => option.optionText).join(" · ")}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {question.options.map((option) => {
                      const correct = option.isCorrect === 1 || option.isCorrect === true;
                      return (
                        <li
                          key={option.id}
                          className={`w-full md:w-[80%] border rounded-md p-2 flex items-center gap-2 ${
                            correct
                              ? "border-green-400 dark:border-green-600 bg-green-50 dark:bg-green-950/40"
                              : "border-gray4"
                          }`}
                        >
                          {correct ? (
                            <IoCheckbox
                              className="text-2xl text-green-600 dark:text-green-400"
                              aria-label={t("Correct")}
                            />
                          ) : (
                            <MdOutlineCheckBoxOutlineBlank
                              className="text-2xl text-gray"
                              aria-hidden="true"
                            />
                          )}
                          <span className="text-darkGray">{option.optionText}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        )}
      </QueryState>
    </Modal>
  );
};

export default QuizQuestionsModal;
