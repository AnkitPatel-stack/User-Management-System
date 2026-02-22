const User = require('../models/User');
const { cloudinary } = require('../config/cloudinary');
const { successResponse, errorResponse } = require('../utils/response');

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, bio } = req.body;
    const userId = req.user._id;

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (bio !== undefined) updateData.bio = bio;

    const user = await User.findByIdAndUpdate(userId, updateData, {
      new: true,
      runValidators: true,
    });

    return successResponse(res, 200, 'Profile updated successfully.', { user });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Upload / update profile picture
// @route   PUT /api/users/profile/picture
// @access  Private
exports.updateProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return errorResponse(res, 400, 'Please upload an image file.');
    }

    const userId = req.user._id;
    const user = await User.findById(userId);

    // Delete old picture from Cloudinary
    if (user.profilePicturePublicId) {
      await cloudinary.uploader.destroy(user.profilePicturePublicId);
    }

    user.profilePicture = req.file.path;
    user.profilePicturePublicId = req.file.filename;
    await user.save({ validateBeforeSave: false });

    return successResponse(res, 200, 'Profile picture updated.', {
      profilePicture: user.profilePicture,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Change password
// @route   PUT /api/users/change-password
// @access  Private
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');

    if (!user.password) {
      return errorResponse(res, 400, 'You signed up with Google. Please use the Google sign-in.');
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return errorResponse(res, 400, 'Current password is incorrect.');
    }

    if (currentPassword === newPassword) {
      return errorResponse(res, 400, 'New password must be different from current password.');
    }

    user.password = newPassword;
    await user.save();

    return successResponse(res, 200, 'Password changed successfully.');
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};
