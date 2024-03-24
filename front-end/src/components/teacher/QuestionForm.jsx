import { useTranslation } from "react-i18next";
import { translateMessage } from "../../i18n/messages";
import { useFieldArray } from "react-hook-form";
import { IoMdAdd } from "react-icons/io";
import questionService from "../../services/question";
import useZodForm from "../../hooks/useZodForm";
import {
  MAX_OPTIONS,
  MIN_OPTIONS,
  QUESTION_TYPES,
  questionPayload,
  questionSchema,
} from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import { notifySuccess } from "../../utils/notify";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";

const blankOption = () => ({ text: "", isCorrect: false });
const blankOptions = () => Array.from({ length: MIN_OPTIONS }, blankOption);
const emptyQuestion = () => ({
  questionText: "",
  type: "multiple",
  note: 1,
  options: blankOptions(),
  trueFalseAnswer: "",
});

/** The option rows each type starts with when the teacher switches to it. */
const rowsFor = (type, current) => {
  if (type === "true_false") return [];
  if (type === "short_answer") {
    const texts = current.filter((option) => option.text.trim());
    return texts.length ? texts.map(({ text }) => ({ text, isCorrect: true })) : [blankOption()];
  }
  return current.length >= MIN_OPTIONS
    ? current.map((option) => ({ ...option, isCorrect: false }))
    : blankOptions();
};

/**
 * Adds a question to a quiz: several right options, exactly one, true or
 * false, or a short answer typed by the student (with the answers accepted).
 */
const QuestionForm = ({ quizId, onAdded }) => {
  const { t } = useTranslation();
  const form = useZodForm(questionSchema, { defaultValues: emptyQuestion() });
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = form;
  // useFieldArray keys each row, so an input stays bound to its option when another is removed
  const { fields, append, remove, replace } = useFieldArray({ control, name: "options" });
  const type = watch("type");
  const options = watch("options");
  const answerError = errors.correctAnswer?.message;
  const shortAnswer = type === "short_answer";
  const minRows = shortAnswer ? 1 : MIN_OPTIONS;

  const changeType = (next) => {
    setValue("type", next);
    replace(rowsFor(next, getValues("options")));
    setValue("trueFalseAnswer", "");
  };

  /** One right option: picking one unmarks the others. */
  const pickSingle = (index) =>
    options.forEach((_, i) => setValue(`options.${i}.isCorrect`, i === index));

  const save = handleSubmit(async (values) => {
    try {
      // the API calls a question's points its "note"
      const response = await questionService.create({ quizId, ...questionPayload(values) });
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
      <h3 className="text-xl font-medium text-darkGray mb-2">{t("New question")}</h3>
      <Alert>{errors.root?.server?.message}</Alert>
      <TextField
        label={t("Question")}
        multiline
        rows={2}
        error={errors.questionText?.message}
        {...register("questionText")}
      />
      <fieldset className="mb-4">
        <legend className="text-gray font-medium mb-2">{t("Kind of answer")}</legend>
        <div className="flex flex-wrap gap-2">
          {QUESTION_TYPES.map((item) => (
            <label
              key={item.value}
              className={`flex items-center gap-2 border rounded-md px-3 py-2 cursor-pointer text-sm ${
                type === item.value ? "border-blueState bg-page" : "border-gray4"
              }`}
            >
              <input
                type="radio"
                name="question-type"
                value={item.value}
                checked={type === item.value}
                onChange={() => changeType(item.value)}
              />
              {t(item.label)}
            </label>
          ))}
        </div>
      </fieldset>
      <TextField
        label={t("Points")}
        type="number"
        min={0}
        max={100}
        step={0.5}
        className="sm:max-w-[10rem]"
        error={errors.note?.message}
        {...register("note")}
      />

      {type === "true_false" ? (
        <fieldset aria-describedby={answerError ? "question-answer-error" : undefined}>
          <legend className="text-gray font-medium mb-2">{t("Right answer")}</legend>
          <div className="flex gap-6">
            {["true", "false"].map((value) => (
              <label key={value} className="flex items-center gap-2">
                <input type="radio" value={value} {...register("trueFalseAnswer")} />
                {value === "true" ? t("True") : t("False")}
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <fieldset aria-describedby={answerError ? "question-answer-error" : undefined}>
          <legend className="text-gray font-medium mb-2">
            {shortAnswer ? t("Accepted answers") : t("Options")}
          </legend>
          {shortAnswer && (
            <p className="text-sm text-gray mb-2">
              {t("Case, accents and extra spaces are ignored when answers are compared.")}
            </p>
          )}
          {fields.map((field, index) => (
            <div key={field.id} className="flex items-start gap-3 mb-3">
              <TextField
                label={
                  shortAnswer
                    ? t("Accepted answer {{number}}", { number: index + 1 })
                    : t("Option {{number}}", { number: index + 1 })
                }
                className="flex-1 !mb-0"
                error={errors.options?.[index]?.text?.message}
                {...register(`options.${index}.text`)}
              />
              {type === "multiple" && (
                <label className="flex items-center gap-2 mt-9 whitespace-nowrap">
                  <input type="checkbox" {...register(`options.${index}.isCorrect`)} />
                  {t("Correct")}
                </label>
              )}
              {type === "single" && (
                <label className="flex items-center gap-2 mt-9 whitespace-nowrap">
                  <input
                    type="radio"
                    name="single-correct"
                    checked={Boolean(options[index]?.isCorrect)}
                    onChange={() => pickSingle(index)}
                  />
                  {t("Correct")}
                </label>
              )}
              {fields.length > minRows && (
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="mt-8 px-2 py-1 text-sm text-red-700 dark:text-red-300 hover:underline"
                  aria-label={
                    shortAnswer
                      ? t("Remove accepted answer {{number}}", { number: index + 1 })
                      : t("Remove option {{number}}", { number: index + 1 })
                  }
                >
                  {t("Remove")}
                </button>
              )}
            </div>
          ))}
        </fieldset>
      )}
      {answerError && (
        <p id="question-answer-error" className="text-sm text-red-700 dark:text-red-300">
          {translateMessage(t, answerError)}
        </p>
      )}
      <div className="flex items-center justify-between mt-4">
        {type === "true_false" ? (
          <span />
        ) : (
          <Button
            variant="ghost"
            onClick={() => append(shortAnswer ? { text: "", isCorrect: true } : blankOption())}
            disabled={fields.length >= MAX_OPTIONS}
            className="flex items-center gap-1"
          >
            <IoMdAdd aria-hidden="true" />
            {shortAnswer ? t("Add an accepted answer") : t("Add option")}
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t("Adding...") : t("Add question")}
        </Button>
      </div>
    </form>
  );
};

export default QuestionForm;
