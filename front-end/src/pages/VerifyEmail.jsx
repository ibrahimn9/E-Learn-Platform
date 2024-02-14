import React, { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import auth from "../services/auth";
import { useStateContext } from "../context/StateContext";
import { sessionFrom } from "../utils/user";
import { errorMessage } from "../utils/apiError";

// Landing page of the link sent by email: confirms the account through the
// API, which also opens the session, then redirects to the user's home.
const VerifyEmail = () => {
  const { userId, token } = useParams();
  const navigate = useNavigate();
  const { setUserData } = useStateContext();
  const [status, setStatus] = useState("pending");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const verify = async () => {
      try {
        const response = await auth.verifyEmail(userId, token);
        const session = sessionFrom(response);
        setUserData(session);
        setStatus("success");
        navigate(`/${session.role}/${session.userData.id}`, {
          replace: true,
        });
      } catch (error) {
        setStatus("error");
        setErrorMsg(errorMessage(error, "This link is invalid or has expired."));
      }
    };
    verify();
  }, [userId, token]);

  return (
    <div className="h-screen w-full auth-bg flex justify-center items-center">
      <div className="w-[95%] md:w-[70%] lg:w-[42%] flex flex-col items-center text-center">
        {status === "pending" && (
          <h3 className="text-2xl font-semibold">Verifying your email…</h3>
        )}
        {status === "error" && (
          <>
            <h3 className="text-2xl font-semibold">Verification failed</h3>
            <p className="text-darkGray2 mt-2">{errorMsg}</p>
            <Link to="/auth" className="text-blueState font-semibold mt-6">
              Back to sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
