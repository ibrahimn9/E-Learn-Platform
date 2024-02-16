import { useId } from "react";
import { inputClass } from "./TextField";

/** A labelled file picker; `onFile` receives the chosen File or null. */
const FileField = ({ label, accept, onFile, hint, required = false }) => {
  const id = useId();
  return (
    <div className="mb-4">
      <label htmlFor={id} className="text-[#606060] font-medium block mb-1">
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept={accept}
        required={required}
        onChange={(event) => onFile(event.target.files[0] ?? null)}
        className={`${inputClass} file:mr-4 file:rounded file:border-0 file:bg-blueState file:px-3 file:py-1 file:text-white`}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-gray">
          {hint}
        </p>
      )}
    </div>
  );
};

export default FileField;
