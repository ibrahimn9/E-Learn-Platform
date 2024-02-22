import { useEffect, useState } from "react";
import { questionTypeLabel } from "../../forms/schemas";
import { useQuestionBank } from "../../queries";
import questionService from "../../services/question";
import { notifyError, notifySuccess } from "../../utils/notify";
import Button from "../ui/Button";
import QueryState from "../ui/QueryState";
import SearchInput from "../ui/SearchInput";

/** Waits until the user stops typing before searching. */
const useDebounced = (value, delay = 300) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};

/**
 * The module's question bank: the questions of its other quizzes, to tick
 * and copy into this quiz. Copies can be edited without touching the
 * originals.
 */
const QuestionBankPicker = ({ quiz, onImported }) => {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(() => new Set());
  const [importing, setImporting] = useState(false);
  const bank = useQuestionBank(quiz.moduleId, useDebounced(search.trim()));

  const toggle = (id) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const copy = async () => {
    setImporting(true);
    try {
      const response = await questionService.importQuestions(quiz.id, [...selected]);
      notifySuccess(response.data.message, "Questions added");
      setSelected(new Set());
      onImported();
    } catch (error) {
      notifyError(error, "The questions could not be added.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <section aria-labelledby="bank-heading" className="border border-gray4 rounded-md p-4 mt-4">
      <h3 id="bank-heading" className="text-xl font-medium text-darkGray">
        Question bank
      </h3>
      <p className="text-sm text-gray mb-3">
        Questions of the module&apos;s other quizzes. Ticked ones are copied into this quiz.
      </p>
      <SearchInput label="Search the questions" value={search} onChange={setSearch} />
      <QueryState
        query={bank}
        isEmpty={(rows) => rows.filter((q) => q.quizId !== quiz.id).length === 0}
        empty={<p className="mt-4 text-gray">No question to reuse in this module yet.</p>}
      >
        {(rows) => (
          <ul className="mt-4 max-h-80 overflow-y-auto divide-y divide-gray5">
            {rows
              .filter((question) => question.quizId !== quiz.id)
              .map((question) => (
                <li key={question.id}>
                  <div className="flex items-start gap-3 py-2">
                    <input
                      id={`bank-question-${question.id}`}
                      type="checkbox"
                      className="mt-1 h-4 w-4 accent-blueState"
                      checked={selected.has(question.id)}
                      onChange={() => toggle(question.id)}
                    />
                    <label htmlFor={`bank-question-${question.id}`} className="cursor-pointer">
                      <span className="block text-darkGray">{question.questionText}</span>
                      <span className="block text-sm text-gray">
                        {questionTypeLabel(question.type)} · {question.note}{" "}
                        {Number(question.note) === 1 ? "point" : "points"} · from{" "}
                        {question.quizName}
                      </span>
                    </label>
                  </div>
                </li>
              ))}
          </ul>
        )}
      </QueryState>
      <div className="mt-4 flex justify-end">
        <Button onClick={copy} disabled={selected.size === 0 || importing}>
          {importing
            ? "Adding..."
            : `Add ${selected.size || ""} question${selected.size === 1 ? "" : "s"}`.replace(
                "  ",
                " "
              )}
        </Button>
      </div>
    </section>
  );
};

export default QuestionBankPicker;
