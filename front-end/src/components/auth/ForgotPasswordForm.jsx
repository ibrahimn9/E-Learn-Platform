import { useTranslation } from "react-i18next";
import useZodForm from "../../hooks/useZodForm";
import { forgotPasswordSchema } from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import Alert from "../ui/Alert";
import TextField from "../ui/TextField";

/** Asks for the email that receives a password reset link. */
const ForgotPasswordForm = ({ requestReset }) => {
  const { t } = useTranslation();
  const form = useZodForm(forgotPasswordSchema, { defaultValues: { email: "" } });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const submit = handleSubmit(async ({ email }) => {
    try {
      await requestReset(email);
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="mt-10 w-[80%]">
      <Alert>{errors.root?.server?.message}</Alert>
      <TextField
        label={t("Email")}
        type="email"
        autoComplete="email"
        placeholder="you@esi-sba.dz"
        error={errors.email?.message}
        {...register("email")}
      />
      <button
        type="submit"
        disabled={isSubmitting}
        className="py-3 w-full rounded-md bg-blueState text-white font-semibold mt-2 hover:opacity-[0.8] transition-[0.3s] disabled:opacity-50"
      >
        {isSubmitting ? t("Sending...") : t("Send the reset link")}
      </button>
    </form>
  );
};

export default ForgotPasswordForm;
