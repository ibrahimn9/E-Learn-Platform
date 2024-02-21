const asyncHandler = require("express-async-handler");
const profileService = require("../services/profileService");
const { setAuthCookie } = require("../utils/authCookie");

/**
 * @desc    Change the signed-in user's name
 * @route   PATCH /api/v1/auth/me
 * @access  signed in
 */
const updateMe = asyncHandler(async (req, res) => {
	const user = await profileService.updateProfile(req.user.id, req.body);
	res.status(200).json({ message: "Profile updated", data: { user, role: req.role } });
});

/**
 * @desc    Change the password ({ currentPassword, newPassword }); every
 *          other session ends, this one gets a new cookie
 * @route   PUT /api/v1/auth/password
 * @access  signed in
 */
const changePassword = asyncHandler(async (req, res) => {
	const { token, user, role } = await profileService.changePassword(req.user.id, req.body);
	setAuthCookie(res, token)
		.status(200)
		.json({ message: "Password changed, other sessions were signed out", data: { user, role } });
});

/**
 * @desc    Upload a profile picture (multipart field "avatar": PNG, JPEG or WebP, 2 MB)
 * @route   PUT /api/v1/auth/me/avatar
 * @access  signed in
 */
const uploadAvatar = asyncHandler(async (req, res) => {
	const user = await profileService.setAvatar(req.user.id, req.file);
	res.status(200).json({ message: "Profile picture updated", data: { user, role: req.role } });
});

/**
 * @route   DELETE /api/v1/auth/me/avatar
 * @access  signed in
 */
const deleteAvatar = asyncHandler(async (req, res) => {
	const user = await profileService.removeAvatar(req.user.id);
	res.status(200).json({ message: "Profile picture removed", data: { user, role: req.role } });
});

module.exports = { updateMe, changePassword, uploadAvatar, deleteAvatar };
