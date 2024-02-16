import { toast } from "sonner";
import { errorMessage } from "./apiError";

/** Short confirmation in the corner of the screen. */
export const notifySuccess = (message) => toast.success(message);

/** The server's message for a failed request, or `fallback` when it has none. */
export const notifyError = (error, fallback) => toast.error(errorMessage(error, fallback));
