/** Longest quiz we accept, in minutes. */
const MAX_DURATION_MINUTES = 600;

/** Duration in whole minutes (1..600), or null when not valid. */
const parseDuration = (value) => {
  const minutes = Number(value);
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= MAX_DURATION_MINUTES
    ? minutes
    : null;
};

/**
 * A quiz must end late enough to be taken in full from now:
 * endTime >= now + duration. Returns an error message, or null when valid.
 */
const checkQuizTiming = ({ duration, endTime, now = Date.now() }) => {
  const minutes = parseDuration(duration);
  if (minutes === null) {
    return `Duration must be a whole number of minutes between 1 and ${MAX_DURATION_MINUTES}`;
  }
  const end = new Date(endTime).getTime();
  if (Number.isNaN(end)) return "End time is not a valid date";
  if (end < now + minutes * 60 * 1000) {
    return `End time must be at least ${minutes} minute(s) from now`;
  }
  return null;
};

module.exports = { checkQuizTiming, parseDuration, MAX_DURATION_MINUTES };
