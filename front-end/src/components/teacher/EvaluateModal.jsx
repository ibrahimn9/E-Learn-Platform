import { useTranslation } from "react-i18next";
import assignmentService from "../../services/assignment";
import useZodForm from "../../hooks/useZodForm";
import { DEFAULT_MAX_GRADE, evaluationLabel, evaluationSchema } from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";

/** Gives (or changes) the grade of one student's submission, with feedback. */
const EvaluateModal = ({ assignmentId, submission, onClose, onSaved }) => {
  const { t } = useTranslation();
  const maxGrade = submission.maxGrade ?? DEFAULT_MAX_GRADE;
  const form = useZodForm(evaluationSchema(maxGrade), {
    defaultValues: {
      grade: submission.grade ?? "",
      feedback: submission.feedback ?? "",
    },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async ({ grade, feedback }) => {
    try {
      const response = await assignmentService.evaluateSubmission(assignmentId, {
        studentId: submission.studentId,
        grade,
        feedback,
      });
      notifySuccess(response.data.message, "Grade saved");
      onSaved();
      onClose();
    } catch (error) {
      showServerErrors(error, form, {}, "The grade could not be saved.");
    }
  });

  return (
    <Modal title={t("Grade {{name}}", { name: submission.fullName })} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        {submission.grade == null && submission.status && (
          <p className="mb-4 text-sm text-gray">
            {t("Evaluated before grades existed: {{evaluation}}.", {
              evaluation: t(evaluationLabel(submission.status)),
            })}
          </p>
        )}
        <TextField
          label={t("Grade (out of {{max}})", { max: maxGrade })}
          type="number"
          inputMode="decimal"
          min={0}
          max={maxGrade}
          step="0.25"
          error={errors.grade?.message}
          {...register("grade")}
        />
        <TextField
          label={t("Feedback")}
          multiline
          rows={5}
          hint={t("What was good, what to improve. The student reads it with the grade.")}
          error={errors.feedback?.message}
          {...register("feedback")}
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Saving...") : t("Save grade")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EvaluateModal;
