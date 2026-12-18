const jwt = require('jsonwebtoken');

/**
 * Create a signed JSON Web Token (JWT) for a logged-in user.
 * The token carries only the user's id; the secret stays on the server.
 */
function generateToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

module.exports = generateToken;
