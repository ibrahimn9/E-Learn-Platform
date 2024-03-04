import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";

// only needed once an email was sent: not part of the sign-in page's download
const EmailAnimation = lazy(() => import("./EmailAnimation"));

/**
 * "Check your email" with the address and a way to send the email again.
 * `what` is an English phrase, translated here: "a verification link".
 */
const CheckEmail = ({ what, email, onResend, resending = false, children }) => {
  const { t } = useTranslation();
  return (
    <>
      <div className="w-[180px] h-[180px]" aria-hidden="true">
        <Suspense fallback={null}>
          <EmailAnimation />
        </Suspense>
      </div>
      <h1 className="text-[36px] font-semibold mt-8">{t("Check your email")}</h1>
      <p className="text-darkGray2 mt-2">{t("We sent {{what}} to", { what: t(what) })}</p>
      <p className="text-darkGray2 font-medium">{email}</p>
      <p className="text-darkGray2 mt-8">
        {t("Didn't receive the email?")}{" "}
        <button
          type="button"
          onClick={onResend}
          disabled={resending}
          className="text-link font-semibold hover:underline disabled:opacity-50"
        >
          {resending ? t("Sending...") : t("Click to resend")}
        </button>
      </p>
      {children}
    </>
  );
};

export default CheckEmail;
