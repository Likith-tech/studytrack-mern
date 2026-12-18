/**
 * Central error handler. Controllers pass errors here with next(error),
 * and this middleware turns them into clean JSON responses with the
 * right HTTP status code, instead of every controller repeating that logic.
 */

// Small helper: create an Error that also carries an HTTP status code.
function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Catch requests to routes that do not exist.
function notFound(req, res, next) {
  next(httpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Final error handler (Express recognises it by its 4 parameters).
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Server error';

  // Mongoose validation errors (e.g. missing title) are the client's fault.
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join('; ');
  }

  // Duplicate key, e.g. registering with an email that already exists.
  if (err.code === 11000) {
    statusCode = 409;
    message = 'An account with this email already exists';
  }

  // Malformed ObjectId in the URL, e.g. GET /api/tasks/abc
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid id format';
  }

  if (statusCode === 500) {
    console.error(err);
  }

  res.status(statusCode).json({ message });
}

module.exports = { httpError, notFound, errorHandler };
