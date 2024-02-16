/** Now as a `datetime-local` value (local time, to the minute), e.g. for a `min`. */
export const nowLocalInput = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset(), 0, 0);
  return now.toISOString().slice(0, 16);
};

/** A `datetime-local` value (no time zone) as the absolute instant the API expects. */
export const localInputToIso = (value) => new Date(value).toISOString();
