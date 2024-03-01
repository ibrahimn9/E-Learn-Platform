import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa6";
import images from "../constants/images";
import auth from "../services/auth";
import { useStateContext } from "../context/StateContext";
import { sessionFrom } from "../utils/user";
import { notifyError, notifySuccess } from "../utils/notify";
import AuthLayout from "../components/auth/AuthLayout";
import CheckEmail from "../components/auth/CheckEmail";
import SignInForm from "../components/auth/SignInForm";
import ForgotPasswordForm from "../components/auth/ForgotPasswordForm";

const BackToSignIn = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center gap-2 text-darkGray2 font-medium mt-8 hover:underline"
  >
    <FaArrowLeft className="rtl:-scale-x-100" aria-hidden="true" /> Back to sign in
  </button>
);

/**
 * Sign in, and the screens around it: "verify your email" for an account
 * that is not confirmed yet, "forgot password" and its "check your email".
 */
const Authentication = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUserData } = useStateContext();
  const [screen, setScreen] = useState("signin");
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);

  const signIn = async (values) => {
    const response = await auth.signIn(values);
    if (response.data.data?.verificationRequired) {
      setEmail(values.email);
      setScreen("verifyEmail");
      return;
    }
    const session = sessionFrom(response);
    setUserData(session);
    // back to the page that required signing in, if it is in this role's area
    const home = `/${session.role}/${session.userData.id}`;
    const from = location.state?.from;
    navigate(from && from.startsWith(`/${session.role}/`) ? from : home, { replace: true });
  };

  const requestReset = async (address) => {
    await auth.forgetPassword({ email: address });
    setEmail(address);
    setScreen("resetSent");
  };

  // "Click to resend" on both "check your email" screens
  const resend = async () => {
    setResending(true);
    try {
      if (screen === "verifyEmail") await auth.resendEmail({ email });
      else await auth.forgetPassword({ email });
      notifySuccess("The email was sent again");
    } catch (error) {
      notifyError(error, "The email could not be sent, please retry.");
    } finally {
      setResending(false);
    }
  };

  const toSignIn = () => setScreen("signin");

  return (
    <AuthLayout>
      {screen === "signin" && (
        <>
          <img
            src={images.logo}
            alt="E-Learn"
            width="120"
            className="dark:brightness-0 dark:invert"
          />
          <h1 className="sr-only">Sign in</h1>
          <SignInForm signIn={signIn} onForgotPassword={() => setScreen("forgotPassword")} />
        </>
      )}
      {screen === "forgotPassword" && (
        <>
          <h1 className="text-[36px] font-semibold text-center">Forgot password?</h1>
          <p className="text-darkGray2 mt-1 text-center">
            No worries! Enter your email address and we&apos;ll send you a link to reset it.
          </p>
          <ForgotPasswordForm requestReset={requestReset} />
          <BackToSignIn onClick={toSignIn} />
        </>
      )}
      {screen === "verifyEmail" && (
        <CheckEmail
          what="a verification link"
          email={email}
          onResend={resend}
          resending={resending}
        >
          <BackToSignIn onClick={toSignIn} />
        </CheckEmail>
      )}
      {screen === "resetSent" && (
        <CheckEmail
          what="a password reset link"
          email={email}
          onResend={resend}
          resending={resending}
        >
          <BackToSignIn onClick={toSignIn} />
        </CheckEmail>
      )}
    </AuthLayout>
  );
};

export default Authentication;
