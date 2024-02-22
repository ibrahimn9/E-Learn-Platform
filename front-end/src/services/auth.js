import http from "./http";

const baseUrl = "/auth";

const signIn = (body) => http.post(`${baseUrl}/sign-in`, body);

const resendEmail = (body) => http.post(`${baseUrl}/resend-verification`, body);

const forgetPassword = (body) => http.post(`${baseUrl}/forgot-password`, body);

// The one-time token goes in the body, not in a URL that ends up in logs
const resetPassword = (token, body) => http.post(`${baseUrl}/reset-password`, { ...body, token });

// Confirms an account from the link sent by email (opens a session).
const verifyEmail = (userId, token) => http.post(`${baseUrl}/verify-email`, { userId, token });

// Ends the session on the server (clears the httpOnly cookie).
const logout = () => http.post(`${baseUrl}/sign-out`, null);

// Returns the user of the current session (httpOnly cookie).
const me = () => http.get(`${baseUrl}/me`);

// The signed-in user's own account
const updateMe = (body) => http.patch(`${baseUrl}/me`, body);
const changePassword = (body) => http.put(`${baseUrl}/password`, body);
const uploadAvatar = (formData) =>
  http.put(`${baseUrl}/me/avatar`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
const deleteAvatar = () => http.delete(`${baseUrl}/me/avatar`);

export default {
  updateMe,
  changePassword,
  uploadAvatar,
  deleteAvatar,
  signIn,
  resendEmail,
  forgetPassword,
  resetPassword,
  me,
  verifyEmail,
  logout,
};
