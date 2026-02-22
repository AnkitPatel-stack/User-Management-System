const User = require('../models/User');
const ImpersonationLog = require('../models/ImpersonationLog');
const { cloudinary } = require('../config/cloudinary');
const { generateTokens } = require('../utils/jwt');
const { successResponse, errorResponse } = require('../utils/response');

// @desc    Get all users with pagination, search, filter
// @route   GET /api/admin/users
// @access  Admin
exports.getUsers = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      role,
      isBlocked,
      sortBy = 'createdAt',
      order = 'desc',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    // Build query
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    if (role && ['user', 'admin'].includes(role)) {
      query.role = role;
    }

    if (isBlocked !== undefined) {
      query.isBlocked = isBlocked === 'true';
    }

    const sortOrder = order === 'asc' ? 1 : -1;
    const validSortFields = ['name', 'email', 'createdAt', 'lastLogin', 'role'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';

    const [users, total] = await Promise.all([
      User.find(query)
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(query),
    ]);

    return successResponse(res, 200, 'Users fetched.', {
      users,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1,
      },
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Get single user
// @route   GET /api/admin/users/:id
// @access  Admin
exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return errorResponse(res, 404, 'User not found.');
    return successResponse(res, 200, 'User fetched.', { user });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Create user (by admin)
// @route   POST /api/admin/users
// @access  Admin
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role, phone, bio } = req.body;

    if (!name || !email || !password) {
      return errorResponse(res, 400, 'Name, email, and password are required.');
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) return errorResponse(res, 409, 'Email already exists.');

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'user',
      phone,
      bio,
      createdBy: req.user._id,
    });

    return successResponse(res, 201, 'User created successfully.', { user });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Update user (by admin)
// @route   PUT /api/admin/users/:id
// @access  Admin
exports.updateUser = async (req, res) => {
  try {
    const { name, email, role, phone, bio, isBlocked } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) return errorResponse(res, 404, 'User not found.');

    // Prevent admin from modifying their own role/block status via this route
    if (user._id.toString() === req.user._id.toString() && role !== undefined) {
      return errorResponse(res, 400, 'You cannot change your own role.');
    }

    if (email && email !== user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) return errorResponse(res, 409, 'Email already in use.');
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (role !== undefined) updateData.role = role;
    if (phone !== undefined) updateData.phone = phone;
    if (bio !== undefined) updateData.bio = bio;
    if (isBlocked !== undefined) updateData.isBlocked = isBlocked;

    const updatedUser = await User.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    return successResponse(res, 200, 'User updated successfully.', { user: updatedUser });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Admin
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return errorResponse(res, 404, 'User not found.');

    if (user._id.toString() === req.user._id.toString()) {
      return errorResponse(res, 400, 'You cannot delete your own account.');
    }

    // Delete profile picture from cloudinary
    if (user.profilePicturePublicId) {
      await cloudinary.uploader.destroy(user.profilePicturePublicId).catch(() => {});
    }

    await User.findByIdAndDelete(req.params.id);

    return successResponse(res, 200, 'User deleted successfully.');
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Block / Unblock user
// @route   PATCH /api/admin/users/:id/block
// @access  Admin
exports.toggleBlockUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return errorResponse(res, 404, 'User not found.');

    if (user._id.toString() === req.user._id.toString()) {
      return errorResponse(res, 400, 'You cannot block your own account.');
    }

    user.isBlocked = !user.isBlocked;
    await user.save({ validateBeforeSave: false });

    const action = user.isBlocked ? 'blocked' : 'unblocked';
    return successResponse(res, 200, `User ${action} successfully.`, {
      isBlocked: user.isBlocked,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Start impersonating a user
// @route   POST /api/admin/users/:id/impersonate
// @access  Admin
exports.impersonateUser = async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return errorResponse(res, 404, 'User not found.');

    if (targetUser._id.toString() === req.user._id.toString()) {
      return errorResponse(res, 400, 'You cannot impersonate yourself.');
    }

    if (targetUser.role === 'admin') {
      return errorResponse(res, 400, 'You cannot impersonate another admin.');
    }

    // Log the impersonation
    const log = await ImpersonationLog.create({
      adminId: req.user._id,
      targetUserId: targetUser._id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    // Generate token with impersonation context
    const impersonateToken = require('jsonwebtoken').sign(
      {
        id: targetUser._id,
        email: targetUser.email,
        role: targetUser.role,
        impersonatedBy: req.user._id,
        impersonationLogId: log._id,
      },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );

    return successResponse(res, 200, `Now impersonating ${targetUser.name}.`, {
      impersonateToken,
      targetUser,
      impersonationLogId: log._id,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Stop impersonation and switch back
// @route   POST /api/admin/impersonate/stop
// @access  Admin
exports.stopImpersonation = async (req, res) => {
  try {
    const { impersonationLogId } = req.body;

    if (impersonationLogId) {
      await ImpersonationLog.findByIdAndUpdate(impersonationLogId, {
        endedAt: new Date(),
      });
    }

    const { accessToken, refreshToken } = generateTokens(req.user);

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    };

    res.cookie('accessToken', accessToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.cookie('refreshToken', refreshToken, { ...cookieOptions, maxAge: 30 * 24 * 60 * 60 * 1000 });

    return successResponse(res, 200, 'Switched back to admin account.', { accessToken });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Get impersonation logs
// @route   GET /api/admin/impersonation-logs
// @access  Admin
exports.getImpersonationLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [logs, total] = await Promise.all([
      ImpersonationLog.find()
        .populate('adminId', 'name email')
        .populate('targetUserId', 'name email')
        .sort({ startedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      ImpersonationLog.countDocuments(),
    ]);

    return successResponse(res, 200, 'Logs fetched.', {
      logs,
      pagination: {
        total,
        page: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Get dashboard stats
// @route   GET /api/admin/stats
// @access  Admin
exports.getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      blockedUsers,
      adminCount,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isBlocked: false }),
      User.countDocuments({ isBlocked: true }),
      User.countDocuments({ role: 'admin' }),
      User.find().sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    return successResponse(res, 200, 'Stats fetched.', {
      stats: { totalUsers, activeUsers, blockedUsers, adminCount },
      recentUsers,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};
