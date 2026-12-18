const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

/**
 * Build the Express app. Kept separate from server.js so tests can
 * import the app and call it with supertest, without opening a port
 * or connecting to a real database.
 */
function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
    })
  );
  app.use(express.json());

  // Simple health check: confirms the API is up.
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'StudyTrack API' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/tasks', taskRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
