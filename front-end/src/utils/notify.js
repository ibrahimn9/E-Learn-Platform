import { toast } from "sonner";
import i18n from "../i18n";
import { translateMessage } from "../i18n/messages";
import { errorMessage } from "./apiError";

/**
 * Short confirmation in the corner of the screen, in the user's language.
 * `fallback` covers answers without a body, such as 204 No Content after a
 * delete.
 */
export const notifySuccess = (message, fallback = "Done") =>
  toast.success(translateMessage(i18n.t, message || fallback));

/** The server's message for a failed request, or `fallback` when it has none. */
export const notifyError = (error, fallback) => toast.error(errorMessage(error, fallback));
