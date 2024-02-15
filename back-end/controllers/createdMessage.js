/**
 * Response body for a created account: a password was given (invited is
 * null), or an invitation email was sent, or it failed.
 */
const createdMessage = (label, invited) => {
	if (invited === null) return { message: `${label} added successfully` };
	return invited
		? { message: `${label} inserted, an invitation email was sent` }
		: {
				message: `${label} inserted, but the invitation email could not be sent`,
				warning: "Ask the user to use 'forgot password' to set a password",
			};
};

module.exports = createdMessage;
