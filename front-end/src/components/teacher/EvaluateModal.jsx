import assignmentService from "../../services/assignment";
import useZodForm from "../../hooks/useZodForm";
import { EVALUATIONS, evaluationSchema } from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";

/** Gives (or changes) the evaluation of one student's submission. */
const EvaluateModal = ({ assignmentId, submission, onClose, onSaved }) => {
  const form = useZodForm(evaluationSchema, {
    // an older free-text evaluation is not one of the choices: start from none
    defaultValues: {
      status: EVALUATIONS.some((evaluation) => evaluation.value === submission.status)
        ? submission.status
        : "",
    },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async (values) => {
    try {
      const response = await assignmentService.evaluateSubmission(assignmentId, {
        studentId: submission.studentId,
        ...values,
      });
      notifySuccess(response.data.message, "Evaluation saved");
      onSaved();
      onClose();
    } catch (error) {
      showServerErrors(error, form, {}, "The evaluation could not be saved.");
    }
  });

  return (
    <Modal title={`Evaluate ${submission.fullName}`} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField label="Evaluation" select error={errors.status?.message} {...register("status")}>
          <option value="">Choose an evaluation</option>
          {EVALUATIONS.map((evaluation) => (
            <option key={evaluation.value} value={evaluation.value}>
              {evaluation.label}
            </option>
          ))}
        </TextField>
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save evaluation"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EvaluateModal;
