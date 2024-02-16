const tones = {
  error: "bg-red-50 border-red-300 text-red-800",
  success: "bg-green-50 border-green-300 text-green-800",
  info: "bg-blue-50 border-blue-200 text-primary",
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
