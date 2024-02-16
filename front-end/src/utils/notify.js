import { toast } from "sonner";
import { errorMessage } from "./apiError";

/**
 * Short confirmation in the corner of the screen. `fallback` covers answers
 * without a body, such as 204 No Content after a delete.
 */
export const notifySuccess = (message, fallback = "Done") => toast.success(message || fallback);

/** The server's message for a failed request, or `fallback` when it has none. */
export const notifyError = (error, fallback) => toast.error(errorMessage(error, fallback));
