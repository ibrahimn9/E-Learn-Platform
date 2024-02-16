import { useFieldArray } from "react-hook-form";
import { IoMdAdd } from "react-icons/io";
import questionService from "../../services/question";
import useZodForm from "../../hooks/useZodForm";
import { MAX_OPTIONS, MIN_OPTIONS, questionSchema } from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import { notifySuccess } from "../../utils/notify";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";

const blankOption = () => ({ text: "", isCorrect: false });
const emptyQuestion = () => ({
  questionText: "",
  note: 1,
  options: Array.from({ length: MIN_OPTIONS }, blankOption),
});

/** Adds a multiple-choice question (2 to 10 options, at least one correct) to a quiz. */
const QuestionForm = ({ quizId, onAdded }) => {
  const form = useZodForm(questionSchema, { defaultValues: emptyQuestion() });
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = form;
  // useFieldArray keys each row, so an input stays bound to its option when another is removed
  const { fields, append, remove } = useFieldArray({ control, name: "options" });
  const optionsError = errors.correctAnswer?.message;

  const save = handleSubmit(async (values) => {
    try {
      // the API calls a question's points its "note"
      const response = await questionService.create({ quizId, ...values });
      notifySuccess(response.data.message, "Question added");
      reset(emptyQuestion());
      onAdded();
    } catch (error) {
      // the API's "options" message (none correct, too many...) goes to the Alert
      showServerErrors(error, form);
    }
  });

  return (
    <form onSubmit={save} noValidate className="border border-gray4 rounded-md p-4 mt-4">
      <h3 className="text-xl font-medium text-darkGray mb-2">New question</h3>
      <Alert>{errors.root?.server?.message}</Alert>
      <TextField
        label="Question"
        multiline
        rows={2}
        error={errors.questionText?.message}
        {...register("questionText")}
      />
      <TextField
        label="Points"
        type="number"
        min={0}
        max={100}
        step={0.5}
        className="sm:max-w-[10rem]"
        error={errors.note?.message}
        {...register("note")}
      />
      <fieldset aria-describedby={optionsError ? "question-options-error" : undefined}>
        <legend className="text-[#606060] font-medium mb-2">Options</legend>
        {fields.map((field, index) => (
          <div key={field.id} className="flex items-start gap-3 mb-3">
            <TextField
              label={`Option ${index + 1}`}
              className="flex-1 !mb-0"
              error={errors.options?.[index]?.text?.message}
              {...register(`options.${index}.text`)}
            />
            <label className="flex items-center gap-2 mt-9 whitespace-nowrap">
              <input type="checkbox" {...register(`options.${index}.isCorrect`)} />
              Correct
            </label>
            {fields.length > MIN_OPTIONS && (
              <button
                type="button"
                onClick={() => remove(index)}
                className="mt-8 px-2 py-1 text-sm text-red-700 hover:underline"
                aria-label={`Remove option ${index + 1}`}
              >
                Remove
              </button>
            )}
          </div>
        ))}
        {optionsError && (
          <p id="question-options-error" className="text-sm text-red-700">
            {optionsError}
          </p>
        )}
      </fieldset>
      <div className="flex items-center justify-between mt-4">
        <Button
          variant="ghost"
          onClick={() => append(blankOption())}
          disabled={fields.length >= MAX_OPTIONS}
          className="flex items-center gap-1"
        >
          <IoMdAdd aria-hidden="true" />
          Add option
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Adding..." : "Add question"}
        </Button>
      </div>
    </form>
  );
};

export default QuestionForm;
