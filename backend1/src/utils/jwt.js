// const jwt = require('jsonwebtoken');

// const generateAccessToken = (payload) => {
//   return jwt.sign(payload, process.env.JWT_SECRET, {
//     expiresIn: process.env.JWT_EXPIRES_IN || '7d',
//   });
// };

// const generateRefreshToken = (payload) => {
//   return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
//     expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
//   });
// };

// const verifyAccessToken = (token) => {
//   return jwt.verify(token, process.env.JWT_SECRET);
// };

// const verifyRefreshToken = (token) => {
//   return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
// };

// const generateTokens = (user) => {
//   const payload = {
//     id: user._id,
//     email: user.email,
//     role: user.role,
//   };
//   return {
//     accessToken: generateAccessToken(payload),
//     refreshToken: generateRefreshToken(payload),
//   };
// };

// module.exports = {
//   generateTokens,
//   verifyAccessToken,
//   verifyRefreshToken,
// };



// const jwt = require('jsonwebtoken');

// const generateToken = (payload) => {
//   if (!process.env.JWT_SECRET) {
//     throw new Error('JWT_SECRET is missing');
//   }

//   return jwt.sign(payload, process.env.JWT_SECRET, {
//     expiresIn: process.env.JWT_EXPIRES_IN || '90d',
//   });
// };

// const verifyToken = (token) => {
//   if (!process.env.JWT_SECRET) {
//     throw new Error('JWT_SECRET is missing');
//   }

//   return jwt.verify(token, process.env.JWT_SECRET);
// };

// module.exports = {
//   generateTokens,
//   verifyAccessToken,
//   verifyRefreshToken,
// };

const jwt = require('jsonwebtoken');

const generateAccessToken = (payload) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing');
  }

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const generateRefreshToken = (payload) => {
  if (!process.env.JWT_REFRESH_SECRET) {
    throw new Error('JWT_REFRESH_SECRET is missing');
  }

  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });
};

const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

const generateTokens = (user) => {
  const payload = {
    id: user._id,
    email: user.email,
    role: user.role,
  };

  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
};

module.exports = {
  generateTokens,
  verifyAccessToken,
  verifyRefreshToken,
};