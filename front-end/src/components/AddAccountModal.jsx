import { useTranslation } from "react-i18next";
import useZodForm from "../hooks/useZodForm";
import { studentAccountSchema, teacherAccountSchema } from "../forms/schemas";
import { PASSWORD_MIN_LENGTH } from "../forms/rules";
import { showServerErrors } from "../forms/serverErrors";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import TextField from "./ui/TextField";
import SelectField from "./ui/SelectField";

const classLabel = (cls) => (cls.specialty ? `${cls.name}/${cls.specialty}` : cls.name);

/**
 * Creates one student or teacher account. Students also get a class and a
 * group. Without a password the API emails the person an invitation instead.
 */
const AddAccountModal = ({ role, classes = [], create, onClose, onCreated }) => {
  const { t } = useTranslation();
  const isStudent = role === "student";
  const form = useZodForm(isStudent ? studentAccountSchema : teacherAccountSchema, {
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      ...(isStudent && { classId: null, groupNumber: "" }),
    },
  });
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async ({ password, ...values }) => {
    try {
      const response = await create(password ? { ...values, password } : values);
      notifySuccess(response.data.message, t("Account created"));
      onCreated();
      onClose();
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <Modal title={isStudent ? t("Add a student") : t("Add a teacher")} onClose={onClose}>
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
          label={t("Password (optional)")}
          type="password"
          autoComplete="new-password"
          hint={t(
            "Leave it empty to email an invitation, so the person chooses their own. Otherwise at least {{count}} characters, with a letter and a digit.",
            { count: PASSWORD_MIN_LENGTH }
          )}
          error={errors.password?.message}
          {...register("password")}
        />
        {isStudent && (
          <>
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
          </>
        )}
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Adding...") : t("Add")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddAccountModal;
