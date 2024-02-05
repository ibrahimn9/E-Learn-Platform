/**
 * Returns a copy of a user row without sensitive fields, safe to send to
 * clients.
 */
const toPublicUser = (user) => {
	if (!user) return user;
	// eslint-disable-next-line no-unused-vars
	const { password, tokenVersion, ...publicFields } = user;
	return publicFields;
};

module.exports = toPublicUser;
