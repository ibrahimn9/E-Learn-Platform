import { lazy, Suspense } from "react";

// only needed once an email was sent: not part of the sign-in page's download
const EmailAnimation = lazy(() => import("./EmailAnimation"));

/** "Check your email" with the address and a way to send the email again. */
const CheckEmail = ({ what, email, onResend, resending = false, children }) => (
  <>
    <div className="w-[180px] h-[180px]" aria-hidden="true">
      <Suspense fallback={null}>
        <EmailAnimation />
      </Suspense>
    </div>
    <h1 className="text-[36px] font-semibold mt-8">Check your email</h1>
    <p className="text-darkGray2 mt-2">We sent {what} to</p>
    <p className="text-darkGray2 font-medium">{email}</p>
    <p className="text-darkGray2 mt-8">
      Didn&apos;t receive the email?{" "}
      <button
        type="button"
        onClick={onResend}
        disabled={resending}
        className="text-blueState font-semibold hover:underline disabled:opacity-50"
      >
        {resending ? "Sending..." : "Click to resend"}
      </button>
    </p>
    {children}
  </>
);

export default CheckEmail;
