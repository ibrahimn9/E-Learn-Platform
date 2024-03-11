import { useTranslation } from "react-i18next";
import admin from "../services/admin";
import useZodForm from "../hooks/useZodForm";
import { editStudentSchema } from "../forms/schemas";
import { showServerErrors } from "../forms/serverErrors";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import TextField from "./ui/TextField";

/** Edits a student's name, email and group (cohort of the same class). */
const EditStudentModal = ({ student, groupNumber, onClose, onSaved }) => {
  const { t } = useTranslation();
  const form = useZodForm(editStudentSchema, {
    defaultValues: {
      fullName: student.fullName,
      email: student.email,
      groupNumber: groupNumber ?? "",
    },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async (values) => {
    try {
      const response = await admin.editStudent(student.id, values);
      notifySuccess(response.data.message, t("Student updated"));
      onSaved();
      onClose();
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <Modal title={t("Edit student")} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField
          label={t("Full name")}
          error={errors.fullName?.message}
          {...register("fullName")}
        />
        <TextField
          label={t("Email")}
          type="email"
          error={errors.email?.message}
          {...register("email")}
        />
        <TextField
          label={t("Group number")}
          type="number"
          min={1}
          max={99}
          error={errors.groupNumber?.message}
          {...register("groupNumber")}
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Saving...") : t("Save changes")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EditStudentModal;
