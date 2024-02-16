import { forwardRef, useId } from "react";

export const inputClass =
  "w-full px-4 py-2 border border-primary rounded-md bg-[#F5F6FA] focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500";

/** A labelled input (or textarea with `multiline`), with the error under it when there is one. */
const TextField = forwardRef(function TextField(
  { label, error, multiline = false, className = "", ...props },
  ref
) {
  const id = useId();
  const Tag = multiline ? "textarea" : "input";
  return (
    <div className={`mb-4 ${className}`}>
      <label htmlFor={id} className="text-[#606060] font-medium block mb-1">
        {label}
      </label>
      <Tag
        ref={ref}
        id={id}
        className={`${inputClass} ${error ? "border-red-500" : ""}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
});

export default TextField;
