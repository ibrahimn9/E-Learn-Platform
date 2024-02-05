/**
 * Password policy shared by every endpoint that sets a password.
 * - at least 10 characters
 * - at least one letter and one digit
 * - not one of the most common (breached) passwords
 */
const MIN_LENGTH = 10;

// Most frequent passwords found in public breach corpora (lower-cased).
const COMMON_PASSWORDS = new Set([
	"123456789a", "1234567890", "12345678910", "0123456789", "1q2w3e4r5t",
	"qwertyuiop", "password1", "password12", "password123", "password1234",
	"azertyuiop", "abcd123456", "abc1234567", "iloveyou12", "qwerty1234",
	"qwerty12345", "123qweasdzxc", "1qaz2wsx3edc", "admin12345", "welcome123",
	"letmein123", "monkey1234", "dragon1234", "football12", "baseball12",
	"sunshine12", "princess12", "passw0rd123", "p@ssw0rd123", "changeme123",
	"esisba2023", "esi-sba2023", "student123", "teacher123", "elearn1234",
]);

/** Returns an error message, or null when the password is acceptable. */
const checkPassword = (password) => {
	if (typeof password !== "string" || password.length < MIN_LENGTH) {
		return `Password must be at least ${MIN_LENGTH} characters long`;
	}
	if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
		return "Password must contain at least one letter and one digit";
	}
	if (COMMON_PASSWORDS.has(password.toLowerCase())) {
		return "This password is too common, please choose another one";
	}
	return null;
};

/** express-validator custom validator. */
const passwordValidator = (value) => {
	const error = checkPassword(value);
	if (error) throw new Error(error);
	return true;
};

module.exports = { checkPassword, passwordValidator, MIN_LENGTH };
