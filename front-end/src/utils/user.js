/** Display name of a user object. */
export const displayName = (user) => user?.fullName ?? "";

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

/**
 * The session kept in the app state, from an auth response
 * ({ data: { user, role } }): { userData, role }.
 */
export const sessionFrom = (response) => ({
  userData: response.data.data.user,
  role: response.data.data.role,
});
