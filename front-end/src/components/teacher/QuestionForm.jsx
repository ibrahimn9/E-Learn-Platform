import { useState } from "react";
import { IoMdAdd } from "react-icons/io";
import questionService from "../../services/question";
import { errorMessage } from "../../utils/apiError";
import { notifySuccess } from "../../utils/notify";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";

// a stable key keeps each input bound to its own option when one is removed
let lastOptionKey = 0;
const blankOption = () => ({ key: ++lastOptionKey, text: "", isCorrect: false });
const blankOptions = () => [blankOption(), blankOption()];

/** Adds a multiple-choice question (2 to 10 options, at least one correct) to a quiz. */
const QuestionForm = ({ quizId, onAdded }) => {
  const [questionText, setQuestionText] = useState("");
  const [points, setPoints] = useState("1");
  const [options, setOptions] = useState(blankOptions);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const updateOption = (key, change) =>
    setOptions((current) =>
      current.map((option) => (option.key === key ? { ...option, ...change } : option))
    );
  const removeOption = (key) =>
    setOptions((current) => current.filter((option) => option.key !== key));

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await questionService.create({
        quizId,
        questionText,
        note: points, // the API calls a question's points its "note"
        options: options.map(({ text, isCorrect }) => ({ text, isCorrect })),
      });
      notifySuccess(response.data.message, "Question added");
      setQuestionText("");
      setPoints("1");
      setOptions(blankOptions());
      onAdded();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="border border-gray4 rounded-md p-4 mt-4">
      <h3 className="text-xl font-medium text-darkGray mb-2">New question</h3>
      <Alert>{error}</Alert>
      <TextField
        label="Question"
        value={questionText}
        onChange={(e) => setQuestionText(e.target.value)}
        required
      />
      <TextField
        label="Points"
        type="number"
        min="0"
        max="100"
        step="0.5"
        value={points}
        onChange={(e) => setPoints(e.target.value)}
        className="sm:max-w-[10rem]"
        required
      />
      <fieldset>
        <legend className="text-[#606060] font-medium mb-2">Options</legend>
        {options.map((option, index) => (
          <div key={option.key} className="flex items-start gap-3 mb-3">
            <TextField
              label={`Option ${index + 1}`}
              value={option.text}
              onChange={(e) => updateOption(option.key, { text: e.target.value })}
              className="flex-1 !mb-0"
              required
            />
            <label className="flex items-center gap-2 mt-9 whitespace-nowrap">
              <input
                type="checkbox"
                checked={option.isCorrect}
                onChange={(e) => updateOption(option.key, { isCorrect: e.target.checked })}
              />
              Correct
            </label>
            {options.length > 2 && (
              <button
                type="button"
                onClick={() => removeOption(option.key)}
                className="mt-8 px-2 py-1 text-sm text-red-700 hover:underline"
                aria-label={`Remove option ${index + 1}`}
              >
                Remove
              </button>
            )}
          </div>
        ))}
      </fieldset>
      <div className="flex items-center justify-between mt-4">
        <Button
          variant="ghost"
          onClick={() => setOptions((current) => [...current, blankOption()])}
          disabled={options.length >= 10}
          className="flex items-center gap-1"
        >
          <IoMdAdd aria-hidden="true" />
          Add option
        </Button>
        <Button
          type="submit"
          disabled={saving || !options.some((option) => option.isCorrect)}
          title={
            options.some((option) => option.isCorrect)
              ? undefined
              : "Mark at least one option as correct"
          }
        >
          {saving ? "Adding..." : "Add question"}
        </Button>
      </div>
    </form>
  );
};

export default QuestionForm;
