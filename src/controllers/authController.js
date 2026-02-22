const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const OAuthProvider = require('../models/OAuthProvider');
const { generateTokens, verifyRefreshToken } = require('../utils/jwt');
const { successResponse, errorResponse } = require('../utils/response');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Helper to set token cookies
const setTokenCookies = (res, accessToken, refreshToken) => {
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  };

  res.cookie('accessToken', accessToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.cookie('refreshToken', refreshToken, {
    ...cookieOptions,
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return errorResponse(res, 409, 'An account with this email already exists.');
    }

    const user = await User.create({ name, email, password });

    const { accessToken, refreshToken } = generateTokens(user);
    setTokenCookies(res, accessToken, refreshToken);

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    return successResponse(res, 201, 'Account created successfully.', {
      user,
      accessToken,
    });
  } catch (error) {
    console.error('Register error:', error);
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !user.password) {
      return errorResponse(res, 401, 'Invalid email or password.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return errorResponse(res, 401, 'Invalid email or password.');
    }

    if (user.isBlocked) {
      return errorResponse(res, 403, 'Your account has been blocked. Contact support.');
    }

    const { accessToken, refreshToken } = generateTokens(user);
    setTokenCookies(res, accessToken, refreshToken);

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    return successResponse(res, 200, 'Login successful.', {
      user,
      accessToken,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @desc    Google OAuth login/register
// @route   POST /api/auth/google
// @access  Public
exports.googleAuth = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return errorResponse(res, 400, 'Google token is required.');

    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;

    // Check if OAuth provider exists
    let oauthProvider = await OAuthProvider.findOne({ provider: 'google', providerId: googleId });

    let user;
    if (oauthProvider) {
      user = await User.findById(oauthProvider.userId);
    } else {
      // Check if user with this email already exists
      user = await User.findOne({ email });
      if (!user) {
        user = await User.create({
          name,
          email,
          profilePicture: picture,
          isEmailVerified: true,
        });
      }

      await OAuthProvider.create({
        userId: user._id,
        provider: 'google',
        providerId: googleId,
        email,
      });
    }

    if (user.isBlocked) {
      return errorResponse(res, 403, 'Your account has been blocked.');
    }

    const { accessToken, refreshToken } = generateTokens(user);
    setTokenCookies(res, accessToken, refreshToken);

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    return successResponse(res, 200, 'Google authentication successful.', {
      user,
      accessToken,
    });
  } catch (error) {
    console.error('Google auth error:', error);
    return errorResponse(res, 500, 'Google authentication failed.');
  }
};

// @desc    Refresh access token
// @route   POST /api/auth/refresh
// @access  Public
exports.refreshToken = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!token) return errorResponse(res, 401, 'Refresh token not found.');

    const decoded = verifyRefreshToken(token);
    const user = await User.findById(decoded.id);
    if (!user || user.isBlocked) {
      return errorResponse(res, 401, 'Invalid session.');
    }

    const { accessToken, refreshToken } = generateTokens(user);
    setTokenCookies(res, accessToken, refreshToken);

    return successResponse(res, 200, 'Token refreshed.', { accessToken });
  } catch (error) {
    return errorResponse(res, 401, 'Invalid or expired refresh token.');
  }
};

// @desc    Logout
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res) => {
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  return successResponse(res, 200, 'Logged out successfully.');
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  return successResponse(res, 200, 'User fetched.', { user: req.user });
};
