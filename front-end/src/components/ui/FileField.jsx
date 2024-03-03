import { forwardRef, useId } from "react";
import { useTranslation } from "react-i18next";
import { translateMessage } from "../../i18n/messages";
import { inputClass } from "./TextField";

/**
 * A labelled file picker with its hint and error. Register it like a text
 * field (`{...register("file")}`): the form value is the input's FileList.
 */
const FileField = forwardRef(function FileField({ label, hint, error, ...props }, ref) {
  const { t } = useTranslation();
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="mb-4">
      <label htmlFor={id} className="text-gray font-medium block mb-1">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        type="file"
        className={`${inputClass} ${
          error ? "border-red-500 dark:border-red-400" : ""
        } file:me-4 file:rounded file:border-0 file:bg-blueState file:px-3 file:py-1 file:text-white`}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...props}
      />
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

export default FileField;
