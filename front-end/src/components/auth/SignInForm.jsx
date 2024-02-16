import useZodForm from "../../hooks/useZodForm";
import { signInSchema } from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import Alert from "../ui/Alert";
import TextField from "../ui/TextField";

/**
 * Email and password. `signIn` resolves when the API accepted them; a
 * rejection is shown on the form.
 */
const SignInForm = ({ signIn, onForgotPassword }) => {
  const form = useZodForm(signInSchema, { defaultValues: { email: "", password: "" } });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const submit = handleSubmit(async (values) => {
    try {
      await signIn(values);
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="mt-10 w-[80%]">
      <Alert>{errors.root?.server?.message}</Alert>
      <TextField
        label="School email"
        type="email"
        autoComplete="username"
        placeholder="you@esi-sba.dz"
        error={errors.email?.message}
        {...register("email")}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <button
        type="button"
        onClick={onForgotPassword}
        className="text-primary font-semibold text-sm ml-1 hover:underline"
      >
        Forgot password?
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        className="py-3 w-full rounded-md bg-blueState text-white font-semibold mt-6 hover:opacity-[0.8] transition-[0.3s] disabled:opacity-50"
      >
        {isSubmitting ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
};

export default SignInForm;
