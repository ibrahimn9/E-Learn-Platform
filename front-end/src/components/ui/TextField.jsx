import { forwardRef, useId } from "react";
import { useTranslation } from "react-i18next";
import { translateMessage } from "../../i18n/messages";

export const inputClass =
  "w-full px-4 py-2 border border-primary rounded-md bg-subtle placeholder:text-gray focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500";

const tags = { input: "input", multiline: "textarea", select: "select" };

/**
 * A labelled input, textarea (`multiline`) or native select (`select`, with
 * its <option>s as children), with its hint and error under it, both linked
 * for screen readers. Forwards its ref, so `{...register("name")}` works.
 */
const TextField = forwardRef(function TextField(
  { label, error, hint, multiline = false, select = false, className = "", children, ...props },
  ref
) {
  const { t } = useTranslation();
  const id = useId();
  const Tag = tags[select ? "select" : multiline ? "multiline" : "input"];
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className={`mb-4 ${className}`}>
      <label htmlFor={id} className="text-gray font-medium block mb-1">
        {label}
      </label>
      <Tag
        ref={ref}
        id={id}
        className={`${inputClass} ${error ? "border-red-500 dark:border-red-400" : ""}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...props}
      >
        {children}
      </Tag>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-gray">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700 dark:text-red-300">
          {translateMessage(t, error)}
        </p>
      )}
    </div>
  );
});

export default TextField;
