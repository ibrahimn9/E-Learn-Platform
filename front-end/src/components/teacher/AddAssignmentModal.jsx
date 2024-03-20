import { useTranslation } from "react-i18next";
import assignmentService from "../../services/assignment";
import useZodForm from "../../hooks/useZodForm";
import { DEFAULT_MAX_GRADE, assignmentSchema } from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import { DOCUMENT_ACCEPT, DOCUMENT_MAX_MB } from "../../constants/uploads";
import { localInputToIso, nowLocalInput } from "../../utils/datetime";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";
import FileField from "../ui/FileField";

/** Publishes an assignment (statement file + deadline) in a module. */
const AddAssignmentModal = ({ moduleId, onClose, onCreated }) => {
  const { t } = useTranslation();
  const form = useZodForm(assignmentSchema, {
    defaultValues: { name: "", description: "", timeEnd: "", maxGrade: "", file: undefined },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async ({ timeEnd, maxGrade, ...values }) => {
    const formData = new FormData();
    formData.append("moduleId", moduleId);
    formData.append("timeEnd", localInputToIso(timeEnd));
    formData.append("maxGrade", String(maxGrade ?? DEFAULT_MAX_GRADE));
    Object.entries(values).forEach(([key, value]) => {
      if (value !== undefined) formData.append(key, value);
    });
    try {
      const response = await assignmentService.create(formData);
      notifySuccess(response.data?.message, "Assignment created");
      onCreated();
      onClose();
    } catch (error) {
      showServerErrors(error, form, {}, "The assignment could not be created.");
    }
  });

  return (
    <Modal title={t("Create an assignment")} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField label={t("Name")} error={errors.name?.message} {...register("name")} />
        <TextField
          label={t("Description")}
          multiline
          rows={3}
          error={errors.description?.message}
          {...register("description")}
        />
        <TextField
          label={t("Deadline")}
          type="datetime-local"
          min={nowLocalInput()}
          error={errors.timeEnd?.message}
          {...register("timeEnd")}
        />
        <TextField
          label={t("Marked out of")}
          type="number"
          inputMode="decimal"
          min={1}
          step="1"
          placeholder={String(DEFAULT_MAX_GRADE)}
          hint={t("The highest grade; {{grade}} when left empty.", { grade: DEFAULT_MAX_GRADE })}
          error={errors.maxGrade?.message}
          {...register("maxGrade")}
        />
        <FileField
          label={t("Statement")}
          accept={DOCUMENT_ACCEPT}
          hint={t(
            "The file students download: PDF, Office, text or an archive, up to {{size}} MB.",
            { size: DOCUMENT_MAX_MB }
          )}
          error={errors.file?.message}
          {...register("file")}
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Creating...") : t("Create assignment")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddAssignmentModal;
