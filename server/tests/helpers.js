// Shared test setup: an in-memory MongoDB, so tests run anywhere
// without a real database installed.
process.env.JWT_SECRET = 'test-secret-for-automated-tests-only';
process.env.JWT_EXPIRES_IN = '1h';

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const createApp = require('../src/app');

let mongoServer;

async function startTestServer() {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  return request(createApp());
}

async function stopTestServer() {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
}

// Register a fresh user through the real API and return { user, token }.
async function registerUser(api, overrides = {}) {
  const body = {
    name: 'Test Student',
    email: `student-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`,
    password: 'secret123',
    ...overrides,
  };
  const res = await api.post('/api/auth/register').send(body);
  return { res, body, token: res.body.token };
}

module.exports = { startTestServer, stopTestServer, registerUser };
