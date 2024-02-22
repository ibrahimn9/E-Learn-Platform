/** @typedef {"admin" | "teacher" | "student"} Role */

/**
 * The signed-in account, as the API sends it (GET /auth/me).
 * @typedef {object} User
 * @property {number} id
 * @property {string} fullName
 * @property {string} email
 * @property {string|null} [avatar]  URL of the profile picture (/avatars/...)
 * @property {Role} role
 * @property {number} [cohortId]     students only
 * @property {number} [groupNumber]  students only
 */

/**
 * The session kept in the app state; empty when nobody is signed in.
 * @typedef {{ userData?: User, role?: Role }} Session
 */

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
/** @returns {Session} */
export const sessionFrom = (response) => ({
  userData: response.data.data.user,
  role: response.data.data.role,
});
