const variants = {
  primary: "bg-blueState text-white hover:opacity-90",
  secondary:
    "bg-surface border border-blueState text-link hover:bg-blue-50 dark:hover:bg-blue-950/40",
  ghost: "bg-gray5 text-darkGray hover:bg-gray4",
  danger: "bg-red-600 text-white hover:bg-red-700",
};

/** The app's buttons. `type` defaults to "button" so a button never submits a form by accident. */
const Button = ({ variant = "primary", type = "button", className = "", ...props }) => (
  <button
    type={type}
    className={`px-4 py-2 rounded-md font-semibold disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState focus-visible:ring-offset-2 ${variants[variant]} ${className}`}
    {...props}
  />
);

export default Button;
