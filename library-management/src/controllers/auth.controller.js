const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Helper to sign a JWT
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// Helper to send consistent auth responses
const sendAuthResponse = (res, statusCode, user, token) => {
  return res.status(statusCode).json({
    success: true,
    data: {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });
};

/**
 * POST /api/auth/register
 * Public — registers a new user. Role is always forced to 'member'.
 */
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check for duplicate email
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    // Role is always 'member' regardless of what the client sends
    const user = await User.create({ name, email, password, role: 'member' });

    const token = signToken(user._id);
    return sendAuthResponse(res, 201, user, token);
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
};

/**
 * POST /api/auth/login
 * Public — authenticates a user and returns a JWT.
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Explicitly select password since it is excluded by default
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = signToken(user._id);
    return sendAuthResponse(res, 200, user, token);
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
};

module.exports = { register, login };
