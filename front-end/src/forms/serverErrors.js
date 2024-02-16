import { errorMessage, fieldErrors } from "../utils/apiError";

/**
 * Shows a failed submit on its form. A 400 from the validators names the
 * fields: each message goes under its field (`apiToForm` maps an API name to
 * the form's when they differ) and the first one gets the focus. Anything
 * else (a conflict, a network error) becomes the form's root error, shown in
 * its Alert.
 *
 * @param {unknown} error  the axios error
 * @param {import("react-hook-form").UseFormReturn<any>} form
 * @param {Record<string, string>} [apiToForm]
 * @param {string} [fallback]
 */
export const showServerErrors = (error, form, apiToForm = {}, fallback) => {
  const fields = Object.keys(form.getValues());
  let placed = false;
  for (const [apiField, message] of Object.entries(fieldErrors(error))) {
    const name = apiToForm[apiField] ?? apiField;
    if (!fields.includes(name)) continue;
    form.setError(name, { type: "server", message }, { shouldFocus: !placed });
    placed = true;
  }
  if (!placed)
    form.setError("root.server", { type: "server", message: errorMessage(error, fallback) });
};
