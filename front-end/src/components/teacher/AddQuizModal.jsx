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

/** Creates a quiz in a module: name, duration in minutes and deadline. */
const AddQuizModal = ({ moduleId, onClose, onCreated }) => {
  const form = useZodForm(quizSchema, {
    defaultValues: { quizName: "", duration: "", endTime: "" },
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
    <Modal title="Add a quiz" onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField label="Name" error={errors.quizName?.message} {...register("quizName")} />
        <TextField
          label="Duration (minutes)"
          type="number"
          min={1}
          max={MAX_QUIZ_MINUTES}
          hint="The time a student has once they open the quiz."
          error={errors.duration?.message}
          {...register("duration")}
        />
        <TextField
          label="Deadline"
          type="datetime-local"
          min={nowLocalInput()}
          error={errors.endTime?.message}
          {...register("endTime")}
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Adding..." : "Add quiz"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddQuizModal;
