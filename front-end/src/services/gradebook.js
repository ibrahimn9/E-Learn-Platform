import http, { API_URL } from "./http";

/** Every student of a module with their quiz scores, grades and average. */
const getGradebook = (moduleId) => http.get(`/modules/${moduleId}/gradebook`);

/** The same gradebook as a CSV file, downloaded by the browser with the session cookie. */
const csvUrl = (moduleId) => `${API_URL}/api/v1/modules/${moduleId}/gradebook?format=csv`;

export default { getGradebook, csvUrl };
