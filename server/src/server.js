require('dotenv').config();
const createApp = require('./app');
const connectDB = require('./config/db');

// Entry point: connect to MongoDB, then start listening for requests.
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`StudyTrack API running on http://localhost:${PORT}`);
  });
});
