/**
 * What signed-in users change about their own account: their name, their
 * password, their profile picture and the notification emails.
 */
const bcrypt = require("bcrypt");
const User = require("../models/user.model");
const ApiError = require("../utils/ApiError");
const createToken = require("../utils/createToken");
const toPublicUser = require("../utils/publicUser");
const { discardUpload, removePublicFile } = require("../utils/files");
const { imageTypeOfFile } = require("../utils/imageType");

const BCRYPT_ROUNDS = 12;

/** A field error the forms show under the field. */
const fieldError = (status, field, message) => {
	const error = new ApiError(message, status);
	error.details = { errors: [{ field, message }] };
	return error;
};

/** The account as the session sees it. */
const publicAccount = async (userId) => toPublicUser(await User.findById(userId));

/** Changes the name and whether notifications are also sent by email. */
const updateProfile = async (userId, { fullName, emailNotifications }) => {
	if (fullName !== undefined) await User.setFullName(userId, fullName.trim());
	if (emailNotifications !== undefined) await User.setEmailNotifications(userId, emailNotifications);
	return publicAccount(userId);
};

/**
 * Changes the password after checking the current one, and ends every
 * other session: the returned token (with the new version) keeps this
 * browser signed in.
 * @returns {Promise<{ token: string, user: object, role: string }>}
 */
const changePassword = async (userId, { currentPassword, newPassword }) => {
	const [[row]] = await User.findPasswordHash(userId);
	if (!row || !(await bcrypt.compare(currentPassword, row.password))) {
		throw fieldError(400, "currentPassword", "The current password is not correct");
	}
	if (await bcrypt.compare(newPassword, row.password)) {
		throw fieldError(400, "newPassword", "Choose a password different from the current one");
	}
	await User.setPasswordHash(userId, await bcrypt.hash(newPassword, BCRYPT_ROUNDS));
	await User.incrementTokenVersion(userId);
	const user = await User.findById(userId);
	return {
		token: createToken([user.id, user.role, user.tokenVersion]),
		user: toPublicUser(user),
		role: user.role,
	};
};

/** Stores a new profile picture, after checking the file really is an image. */
const setAvatar = async (userId, file) => {
	if (!file) throw fieldError(400, "avatar", "Choose a picture");
	if (!(await imageTypeOfFile(file.path))) {
		discardUpload(file);
		throw fieldError(400, "avatar", "The file is not a PNG, JPEG or WebP picture");
	}
	const before = await User.findById(userId);
	await User.setAvatar(userId, `/avatars/${file.filename}`);
	removePublicFile(before?.avatar);
	return publicAccount(userId);
};

/** Clears the avatar of a user, deletes its file and returns the updated account. */
const removeAvatar = async (userId) => {
	const before = await User.findById(userId);
	await User.setAvatar(userId, null);
	removePublicFile(before?.avatar);
	return publicAccount(userId);
};

module.exports = { updateProfile, changePassword, setAvatar, removeAvatar };
