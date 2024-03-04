import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import auth from "../services/auth";
import useZodForm from "../hooks/useZodForm";
import { resetPasswordSchema } from "../forms/schemas";
import { PASSWORD_MIN_LENGTH } from "../forms/rules";
import { showServerErrors } from "../forms/serverErrors";
import AuthLayout from "../components/auth/AuthLayout";
import Alert from "../components/ui/Alert";
import TextField from "../components/ui/TextField";

/** The page of the emailed reset link: choose a new password. */
const ResetPassword = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [done, setDone] = useState(false);
  const form = useZodForm(resetPasswordSchema, {
    defaultValues: { password: "", confirmPassword: "" },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const submit = handleSubmit(async ({ password }) => {
    try {
      await auth.resetPassword(token, { newPassword: password });
      setDone(true);
    } catch (error) {
      // the API's field name, mapped to the form's (not a password)
      showServerErrors(error, form, { newPassword: "password" }); // gitleaks:allow
    }
  });

  return (
    <AuthLayout>
      <h1 className="text-[36px] font-semibold text-center">{t("Reset password")}</h1>
      {done ? (
        <div className="mt-10 w-[80%] text-center">
          <Alert tone="success">{t("Your password was changed.")}</Alert>
          <Link
            to="/auth"
            className="inline-block mt-6 py-3 w-full rounded-md bg-blueState text-white font-semibold hover:opacity-[0.8]"
          >
            {t("Sign in")}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-10 w-[80%]">
          <Alert>
            {token
              ? errors.root?.server?.message
              : t("This link is incomplete, request a new one.")}
          </Alert>
          <TextField
            label={t("New password")}
            type="password"
            autoComplete="new-password"
            hint={t("At least {{count}} characters, with a letter and a digit.", {
              count: PASSWORD_MIN_LENGTH,
            })}
            error={errors.password?.message}
            {...register("password")}
          />
          <TextField
            label={t("Confirm the password")}
            type="password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
          <button
            type="submit"
            disabled={isSubmitting || !token}
            className="py-3 w-full rounded-md bg-blueState text-white font-semibold mt-4 hover:opacity-[0.8] transition-[0.3s] disabled:opacity-50"
          >
            {isSubmitting ? t("Saving...") : t("Reset password")}
          </button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ResetPassword;
