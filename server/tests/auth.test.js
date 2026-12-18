const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, stopTestServer, registerUser } = require('./helpers');

let api;

before(async () => {
  api = await startTestServer();
});
after(stopTestServer);

test('health check responds ok', async () => {
  const res = await api.get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('register creates a user and returns a token, never the password', async () => {
  const { res } = await registerUser(api);
  assert.equal(res.status, 201);
  assert.ok(res.body._id);
  assert.ok(res.body.token);
  assert.equal(res.body.password, undefined);
});

test('register rejects missing fields and short passwords', async () => {
  const missing = await api.post('/api/auth/register').send({ name: 'Only Name' });
  assert.equal(missing.status, 400);

  const short = await api
    .post('/api/auth/register')
    .send({ name: 'Test Student', email: 'short@example.com', password: '123' });
  assert.equal(short.status, 400);
});

test('register rejects a duplicate email with 409', async () => {
  const { body } = await registerUser(api, { email: 'duplicate@example.com' });
  const again = await api.post('/api/auth/register').send(body);
  assert.equal(again.status, 409);
});

test('login works with correct password and fails with wrong password', async () => {
  const { body } = await registerUser(api, { email: 'login@example.com' });

  const ok = await api.post('/api/auth/login').send({ email: body.email, password: body.password });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);

  const wrong = await api.post('/api/auth/login').send({ email: body.email, password: 'wrong-password' });
  assert.equal(wrong.status, 401);
});

test('GET /api/auth/me needs a valid token', async () => {
  const noToken = await api.get('/api/auth/me');
  assert.equal(noToken.status, 401);

  const badToken = await api.get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token');
  assert.equal(badToken.status, 401);

  const { token, body } = await registerUser(api, { email: 'me@example.com' });
  const me = await api.get('/api/auth/me').set('Authorization', `Bearer ${token}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.email, body.email);
});

test('unknown route returns 404 JSON', async () => {
  const res = await api.get('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.match(res.body.message, /Route not found/);
});
