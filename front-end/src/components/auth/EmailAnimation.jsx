import Lottie from "lottie-react";
import animationData from "../../constants/emailSent.json";

/** The "email sent" animation; lottie-web is large, so this file is loaded on demand. */
const EmailAnimation = () => (
  <Lottie
    animationData={animationData}
    loop
    rendererSettings={{ preserveAspectRatio: "xMidYMid slice" }}
  />
);

export default EmailAnimation;
