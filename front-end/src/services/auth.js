import axios from "axios";

const baseUrl = "http://localhost:3000/api/v1/auth";


const signIn = async(body) => {
    return await axios.post(`${baseUrl}/signIn/`, body, { withCredentials: true });
}

const resendEmail = async(body) => {
    return await axios.post(`${baseUrl}/resend-email`, body);
}

const forgetPassword = async(body) => {
    return await axios.post(`${baseUrl}/forgot-password`, body);
}

const resetPassword = async(token, body) => {
    return await axios.post(`${baseUrl}/reset-password/${token}`, body);
}


// Confirms an account from the link sent by email (opens a session).
const verifyEmail = async(userId, token) => {
    return await axios.get(`${baseUrl}/${userId}/verify/${token}`, { withCredentials: true });
}

// Ends the session on the server (clears the httpOnly cookie).
const logout = async() => {
    return await axios.post(`${baseUrl}/logOut`, null, { withCredentials: true });
}

// Returns the user of the current session (httpOnly cookie).
const me = async() => {
    return await axios.get(`${baseUrl}/me`, { withCredentials: true });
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