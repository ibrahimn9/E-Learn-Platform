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
      notifySuccess(response.data.message, "Account created");
      onCreated();
      onClose();
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <Modal title={isStudent ? "Add a student" : "Add a teacher"} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField label="Full name" error={errors.fullName?.message} {...register("fullName")} />
        <TextField
          label="Email"
          type="email"
          error={errors.email?.message}
          {...register("email")}
        />
        <TextField
          label="Password (optional)"
          type="password"
          autoComplete="new-password"
          hint={`Leave it empty to email an invitation, so the person chooses their own. Otherwise at least ${PASSWORD_MIN_LENGTH} characters, with a letter and a digit.`}
          error={errors.password?.message}
          {...register("password")}
        />
        {isStudent && (
          <>
            <SelectField
              control={control}
              name="classId"
              label="Class"
              placeholder="Choose the class"
              options={classes.map((cls) => ({ value: cls.id, label: classLabel(cls) }))}
            />
            <TextField
              label="Group number"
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
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Adding..." : "Add"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddAccountModal;
