import { useTranslation } from "react-i18next";
import classService from "../services/class";
import useZodForm from "../hooks/useZodForm";
import { CLASS_YEARS, addClassSchema } from "../forms/schemas";
import { showServerErrors } from "../forms/serverErrors";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import TextField from "./ui/TextField";

/** Creates a class: a year of the second cycle and a specialty, such as 2CS/ISI. */
const AddClassModal = ({ onClose, onCreated }) => {
  const { t } = useTranslation();
  const form = useZodForm(addClassSchema, { defaultValues: { className: "", specialty: "" } });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async (values) => {
    try {
      const response = await classService.create(values);
      notifySuccess(response.data.message, "Class created");
      onCreated();
      onClose();
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <Modal title={t("Add a class")} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField
          label={t("Year")}
          select
          error={errors.className?.message}
          {...register("className")}
        >
          <option value="">{t("Choose the year")}</option>
          {CLASS_YEARS.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </TextField>
        <TextField
          label={t("Specialty")}
          hint={t("For example ISI or SIW.")}
          error={errors.specialty?.message}
          {...register("specialty")}
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Adding...") : t("Add class")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddClassModal;
