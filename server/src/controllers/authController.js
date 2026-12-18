const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { httpError } = require('../middleware/errorHandler');

// Shape of the user object we send back to the client (never the password).
function userResponse(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    token: generateToken(user._id),
  };
}

/**
 * POST /api/auth/register
 * Create a new account and return the user with a login token.
 */
async function register(req, res, next) {
  try {
    const { name, email, password } = req.body || {};

    // Basic input validation before touching the database.
    if (!name || !email || !password) {
      throw httpError(400, 'Name, email and password are all required');
    }
    if (typeof password !== 'string' || password.length < 6) {
      throw httpError(400, 'Password must be at least 6 characters');
    }

    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      throw httpError(409, 'An account with this email already exists');
    }

    const user = await User.create({ name, email, password });
    res.status(201).json(userResponse(user));
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/login
 * Check email + password and return the user with a login token.
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      throw httpError(400, 'Email and password are required');
    }

    // Password is hidden by default in the schema, so select it explicitly.
    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');

    // Same message for "no such user" and "wrong password", so the API
    // does not reveal which emails are registered.
    if (!user || !(await user.matchPassword(password))) {
      throw httpError(401, 'Invalid email or password');
    }

    res.json(userResponse(user));
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/me  (protected)
 * Return the currently logged-in user. The client uses this on page
 * load to check that a saved token is still valid.
 */
function getMe(req, res) {
  res.json({ _id: req.user._id, name: req.user.name, email: req.user.email });
}

module.exports = { register, login, getMe };
