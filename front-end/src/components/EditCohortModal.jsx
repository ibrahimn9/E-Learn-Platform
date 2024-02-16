import cohortService from "../services/cohort";
import useZodForm from "../hooks/useZodForm";
import { editCohortSchema } from "../forms/schemas";
import { showServerErrors } from "../forms/serverErrors";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import TextField from "./ui/TextField";
import SelectField from "./ui/SelectField";

/** Edits a cohort's group number and its teachers. */
const EditCohortModal = ({ cohort, teachers, onClose, onSaved }) => {
  const form = useZodForm(editCohortSchema, {
    defaultValues: { groupNumber: cohort.groupNumber, teachers: cohort.teachers ?? [] },
  });
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async (values) => {
    try {
      const response = await cohortService.editCohort(cohort.id, values);
      notifySuccess(response.data.message, "Cohort updated");
      onSaved();
      onClose();
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <Modal title={`Edit ${cohort.name} group ${cohort.groupNumber}`} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField
          label="Group number"
          type="number"
          min={1}
          max={99}
          error={errors.groupNumber?.message}
          {...register("groupNumber")}
        />
        <SelectField
          control={control}
          name="teachers"
          label="Teachers"
          placeholder="Choose the teachers"
          multiple
          options={teachers.map((teacher) => ({ value: teacher.id, label: teacher.fullName }))}
          searchPlaceholder="Search teacher"
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EditCohortModal;
