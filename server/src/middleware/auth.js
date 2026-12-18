const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protect a route: only requests with a valid JWT may continue.
 * The client sends the token as:  Authorization: Bearer <token>
 * On success the logged-in user is attached as req.user.
 */
async function protect(req, res, next) {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorised, no token provided' });
  }

  try {
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({ message: 'Not authorised, user no longer exists' });
    }
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Not authorised, token is invalid or expired' });
  }
}

module.exports = { protect };
