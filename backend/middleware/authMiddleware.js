const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes - requires valid JWT
const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'culinary_compass_default_secret_key_2026'
      );

      const user = await User.findById(decoded.id).select('-password');
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User belonging to this token no longer exists',
        });
      }

      if (user.isEmailVerified === false) {
        return res.status(403).json({
          success: false,
          message: 'Please verify your email address before accessing this resource',
        });
      }

      if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
        return res.status(401).json({
          success: false,
          message: 'Session expired due to password change. Please sign in again.',
        });
      }

      req.user = user;
      return next();
    } catch (error) {
      console.error('Auth token verification error:', error.message);
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token failed or expired',
      });
    }
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no authorization token provided',
    });
  }
};

// Optional auth - if token is provided, attach req.user, otherwise continue
const optionalAuth = async (req, res, next) => {
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'culinary_compass_default_secret_key_2026'
      );
      const user = await User.findById(decoded.id).select('-password');
      if (
        user &&
        user.isEmailVerified !== false &&
        (decoded.tokenVersion ?? 0) === (user.tokenVersion ?? 0)
      ) {
        req.user = user;
      } else {
        req.user = null;
      }
    } catch (error) {
      // If token is invalid, we simply proceed as unauthenticated guest
      req.user = null;
    }
  }
  next();
};

module.exports = { protect, optionalAuth };
