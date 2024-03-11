import { useTranslation } from "react-i18next";
import cohortService from "../services/cohort";
import useZodForm from "../hooks/useZodForm";
import { addCohortSchema } from "../forms/schemas";
import { showServerErrors } from "../forms/serverErrors";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import TextField from "./ui/TextField";
import SelectField from "./ui/SelectField";

const classLabel = (cls) => (cls.specialty ? `${cls.name}/${cls.specialty}` : cls.name);

/** Creates a group of a class (and specialty), with its teachers. */
const AddCohortModal = ({ teachers, classes, onClose, onCreated }) => {
  const { t } = useTranslation();
  const form = useZodForm(addCohortSchema, {
    defaultValues: { classId: null, groupNumber: "", teachers: [] },
  });
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async ({ classId, ...values }) => {
    // the API names the class, it does not take its id
    const cls = classes.find((item) => item.id === classId);
    try {
      const response = await cohortService.createCohort({
        ...values,
        className: cls.name,
        specialty: cls.specialty ?? undefined,
      });
      notifySuccess(response.data.message, "Cohort created");
      onCreated();
      onClose();
    } catch (error) {
      showServerErrors(error, form, { className: "classId", specialty: "classId" });
    }
  });

  return (
    <Modal title={t("Add a cohort")} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <SelectField
          control={control}
          name="classId"
          label={t("Class")}
          placeholder={t("Choose the class")}
          options={classes.map((cls) => ({ value: cls.id, label: classLabel(cls) }))}
        />
        <TextField
          label={t("Group number")}
          type="number"
          min={1}
          max={99}
          error={errors.groupNumber?.message}
          {...register("groupNumber")}
        />
        <SelectField
          control={control}
          name="teachers"
          label={t("Teachers")}
          placeholder={t("Choose the teachers")}
          multiple
          options={teachers.map((teacher) => ({ value: teacher.id, label: teacher.fullName }))}
          searchPlaceholder={t("Search teacher")}
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Adding...") : t("Add cohort")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddCohortModal;
