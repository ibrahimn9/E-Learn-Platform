/**
 * An expected error with the HTTP status to answer with. Services throw
 * it; middlewares/errorHandler.js turns it into the error response.
 */
class ApiError extends Error {
	/**
	 * @param {string} message  shown to the client
	 * @param {number} statusCode
	 */
	constructor(message, statusCode) {
		super(message);
		this.statusCode = statusCode;
		this.status = String(statusCode).startsWith("4") ? "failed" : "Error";
		this.isOperational = true;
		/** Extra fields for the response body, e.g. { errors: [...] }. @type {object | undefined} */
		this.details = undefined;
	}
}

module.exports = ApiError;
