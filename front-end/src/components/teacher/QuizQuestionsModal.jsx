import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { IoMdAdd } from "react-icons/io";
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

/** A quiz's questions with their correct answers; the module editor can add and delete them. */
const QuizQuestionsModal = ({ quiz, canEdit, onClose }) => {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const questionsQuery = useQuizQuestions(quiz.id);
  const [adding, setAdding] = useState(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.quizQuestions(quiz.id) });

  const remove = async (question, number) => {
    if (!(await confirm({ title: `Delete question ${number}?` }))) return;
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
          Close
        </Button>
      }
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-darkGray text-lg font-medium">Questions</h3>
        {canEdit && (
          <Button onClick={() => setAdding(!adding)} className="flex items-center gap-1 text-sm">
            <IoMdAdd aria-hidden="true" />
            {adding ? "Hide the form" : "Add question"}
          </Button>
        )}
      </div>
      {adding && <QuestionForm quizId={quiz.id} onAdded={refresh} />}
      <QueryState
        query={questionsQuery}
        isEmpty={(data) => !data.questions.length}
        empty={<p className="mt-6 text-gray">This quiz has no question yet.</p>}
      >
        {(data) => (
          <ol className="mt-6 space-y-6">
            {data.questions.map((question, index) => (
              <li key={question.id}>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-darkGray font-medium">
                    {index + 1}. {question.questionText}
                    <span className="ml-2 text-sm font-normal text-gray">
                      ({question.note} {Number(question.note) === 1 ? "point" : "points"})
                    </span>
                  </h4>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => remove(question, index + 1)}
                      aria-label={`Delete question ${index + 1}`}
                      className="text-xl text-darkGray hover:text-red-700"
                    >
                      <MdDelete aria-hidden="true" />
                    </button>
                  )}
                </div>
                <ul className="space-y-2">
                  {question.options.map((option) => {
                    const correct = option.isCorrect === 1 || option.isCorrect === true;
                    return (
                      <li
                        key={option.id}
                        className={`w-full md:w-[80%] border rounded-md p-2 flex items-center gap-2 ${
                          correct ? "border-green-400 bg-green-50" : "border-gray4"
                        }`}
                      >
                        {correct ? (
                          <IoCheckbox className="text-2xl text-green-600" aria-label="Correct" />
                        ) : (
                          <MdOutlineCheckBoxOutlineBlank
                            className="text-2xl text-gray4"
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-darkGray">{option.optionText}</span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ol>
        )}
      </QueryState>
    </Modal>
  );
};

export default QuizQuestionsModal;
