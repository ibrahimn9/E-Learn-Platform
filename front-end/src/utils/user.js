/** Display name of a user object (the API used to send `fullname` or `fullName`). */
export const displayName = (user) => user?.fullName ?? user?.fullname ?? "";

/**
 * Up to two initials: first letters of the first and last words,
 * or the first letter alone for a one-word name. Never throws.
 */
export const initials = (name = "") => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
};
