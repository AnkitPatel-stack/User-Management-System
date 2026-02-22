const { verifyAccessToken } = require('../utils/jwt');
const { errorResponse } = require('../utils/response');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      return errorResponse(res, 401, 'Not authenticated. Please log in.');
    }

    const decoded = verifyAccessToken(token);

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return errorResponse(res, 401, 'User no longer exists.');
    }

    if (user.isBlocked) {
      return errorResponse(res, 403, 'Your account has been blocked. Contact support.');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return errorResponse(res, 401, 'Invalid token.');
    }
    if (error.name === 'TokenExpiredError') {
      return errorResponse(res, 401, 'Token expired. Please log in again.');
    }
    return errorResponse(res, 500, 'Authentication error.');
  }
};

const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return errorResponse(res, 403, 'You do not have permission to perform this action.');
    }
    next();
  };
};

// Impersonation-aware protect: if admin is impersonating, use target user context
const impersonationContext = async (req, res, next) => {
  if (req.headers['x-impersonate-user'] && req.user?.role === 'admin') {
    const targetUser = await User.findById(req.headers['x-impersonate-user']);
    if (targetUser) {
      req.impersonatedUser = targetUser;
      req.realUser = req.user;
    }
  }
  next();
};

module.exports = { protect, restrictTo, impersonationContext };
