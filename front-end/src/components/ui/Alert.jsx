const tones = {
  error:
    "bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-800 dark:text-red-200",
  success:
    "bg-green-50 dark:bg-green-950/40 border-green-300 dark:border-green-700 text-green-800 dark:text-green-200",
  info: "bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-primary",
};

/** An inline message, for example the reason a form was refused. Renders nothing without children. */
const Alert = ({ tone = "error", children, className = "" }) => {
  if (!children) return null;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`border rounded-md px-4 py-2 my-2 text-sm ${tones[tone]} ${className}`}
    >
      {children}
    </div>
  );
};

export default Alert;
