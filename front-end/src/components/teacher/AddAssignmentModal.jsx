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
    <Modal title="Create an assignment" onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField label="Name" error={errors.name?.message} {...register("name")} />
        <TextField
          label="Description"
          multiline
          rows={3}
          error={errors.description?.message}
          {...register("description")}
        />
        <TextField
          label="Deadline"
          type="datetime-local"
          min={nowLocalInput()}
          error={errors.timeEnd?.message}
          {...register("timeEnd")}
        />
        <TextField
          label="Marked out of"
          type="number"
          inputMode="decimal"
          min={1}
          step="1"
          placeholder={String(DEFAULT_MAX_GRADE)}
          hint={`The highest grade; ${DEFAULT_MAX_GRADE} when left empty.`}
          error={errors.maxGrade?.message}
          {...register("maxGrade")}
        />
        <FileField
          label="Statement"
          accept={DOCUMENT_ACCEPT}
          hint={`The file students download: PDF, Office, text or an archive, up to ${DOCUMENT_MAX_MB} MB.`}
          error={errors.file?.message}
          {...register("file")}
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Creating..." : "Create assignment"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddAssignmentModal;
