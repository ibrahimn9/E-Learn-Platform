import { useId } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { translateMessage } from "../../i18n/messages";
import SelectMenu from "./SelectMenu";

/**
 * A form field backed by a SelectMenu (one value, or several with
 * `multiple`): label, menu and error, wired to the form with a Controller.
 *
 * @param {object} props
 * @param {import("react-hook-form").Control<any>} props.control
 * @param {string} props.name
 * @param {string} props.label  the field's label
 * @param {string} props.placeholder  the menu's text while nothing is picked
 */
const SelectField = ({ control, name, label, placeholder, className = "", ...menuProps }) => {
  const { t } = useTranslation();
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className={`mb-4 ${className}`}>
          <span id={`${id}-label`} className="text-gray font-medium block mb-1">
            {label}
          </span>
          <SelectMenu
            variant="field"
            label={placeholder}
            value={field.value}
            onChange={field.onChange}
            onClose={field.onBlur}
            fieldRef={field.ref}
            labelledBy={`${id}-label`}
            errorId={fieldState.error ? `${id}-error` : undefined}
            {...menuProps}
          />
          {fieldState.error && (
            <p id={`${id}-error`} className="mt-1 text-sm text-red-700 dark:text-red-300">
              {translateMessage(t, fieldState.error.message)}
            </p>
          )}
        </div>
      )}
    />
  );
};

export default SelectField;
