import i18n from "../i18n";
import { translateMessage } from "../i18n/messages";

/**
 * The message to show for a failed API call, in the user's language. The
 * API answers every error with { status, message, errors? } in English;
 * network failures have no response.
 */
export const errorMessage = (error, fallback = "Something went wrong, please try again.") => {
  const message = error?.response
    ? error.response.data?.message || fallback
    : error?.request
      ? "The server cannot be reached, check your connection."
      : fallback;
  return translateMessage(i18n.t, message);
};

/** Per-field messages of a 400 validation error, keyed by field name. */
export const fieldErrors = (error) =>
  Object.fromEntries(
    (error?.response?.data?.errors || [])
      .filter((item) => item.field)
      .map((item) => [item.field, item.message])
  );
