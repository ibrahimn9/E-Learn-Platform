import { useTranslation } from "react-i18next";
import quizService from "../../services/quiz";
import useZodForm from "../../hooks/useZodForm";
import { MAX_QUIZ_MINUTES, quizSchema } from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import { localInputToIso, nowLocalInput } from "../../utils/datetime";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";

const SETTINGS = [
  {
    name: "shuffleQuestions",
    label: "Shuffle the questions",
    hint: "Each student gets the questions in their own order.",
  },
  {
    name: "shuffleOptions",
    label: "Shuffle the options",
    hint: "The options of each question are mixed for each student (not true or false).",
  },
  {
    name: "reviewAfterDeadline",
    label: "Let students review their answers after the deadline",
    hint: "They see what they answered next to the right answers.",
  },
];

/** Creates a quiz in a module: name, duration in minutes, deadline and settings. */
const AddQuizModal = ({ moduleId, onClose, onCreated }) => {
  const { t } = useTranslation();
  const form = useZodForm(quizSchema, {
    defaultValues: {
      quizName: "",
      duration: "",
      endTime: "",
      shuffleQuestions: false,
      shuffleOptions: false,
      reviewAfterDeadline: true,
    },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async ({ endTime, ...values }) => {
    try {
      const response = await quizService.createQuiz({
        ...values,
        moduleId,
        endTime: localInputToIso(endTime),
      });
      notifySuccess(response.data.message, "Quiz created");
      onCreated();
      onClose();
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <Modal title={t("Add a quiz")} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField label={t("Name")} error={errors.quizName?.message} {...register("quizName")} />
        <TextField
          label={t("Duration (minutes)")}
          type="number"
          min={1}
          max={MAX_QUIZ_MINUTES}
          hint={t("The time a student has once they open the quiz.")}
          error={errors.duration?.message}
          {...register("duration")}
        />
        <TextField
          label={t("Deadline")}
          type="datetime-local"
          min={nowLocalInput()}
          error={errors.endTime?.message}
          {...register("endTime")}
        />
        <fieldset className="space-y-3">
          <legend className="text-gray font-medium mb-2">{t("Settings")}</legend>
          {SETTINGS.map((setting) => (
            <label key={setting.name} className="flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-blueState"
                {...register(setting.name)}
              />
              <span>
                <span className="block text-darkGray">{t(setting.label)}</span>
                <span className="block text-sm text-gray">{t(setting.hint)}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Adding...") : t("Add quiz")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddQuizModal;
