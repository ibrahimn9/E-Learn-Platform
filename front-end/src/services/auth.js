import http from "./http";

const baseUrl = "/auth";


const signIn = async(body) => {
    return await http.post(`${baseUrl}/signIn/`, body);
}

const resendEmail = async(body) => {
    return await http.post(`${baseUrl}/resend-email`, body);
}

const forgetPassword = async(body) => {
    return await http.post(`${baseUrl}/forgot-password`, body);
}

const resetPassword = async(token, body) => {
    return await http.post(`${baseUrl}/reset-password/${token}`, body);
}


// Confirms an account from the link sent by email (opens a session).
const verifyEmail = async(userId, token) => {
    return await http.get(`${baseUrl}/${userId}/verify/${token}`);
}

// Ends the session on the server (clears the httpOnly cookie).
const logout = async() => {
    return await http.post(`${baseUrl}/logOut`, null);
}

// Returns the user of the current session (httpOnly cookie).
const me = async() => {
    return await http.get(`${baseUrl}/me`);
}

export default {
    signIn,
    resendEmail,
    forgetPassword,
    resetPassword,
    me,
    verifyEmail,
    logout,
}