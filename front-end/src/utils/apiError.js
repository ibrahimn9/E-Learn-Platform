/**
 * The message to show for a failed API call. The API answers every error
 * with { status, message, errors? }; network failures have no response.
 */
export const errorMessage = (error, fallback = "Something went wrong, please try again.") => {
  if (error?.response) return error.response.data?.message || fallback;
  if (error?.request) return "The server cannot be reached, check your connection.";
  return fallback;
};

/** Per-field messages of a 400 validation error, keyed by field name. */
export const fieldErrors = (error) =>
  Object.fromEntries(
    (error?.response?.data?.errors || [])
      .filter((item) => item.field)
      .map((item) => [item.field, item.message])
  );
