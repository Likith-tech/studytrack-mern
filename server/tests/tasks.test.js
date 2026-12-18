const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, stopTestServer, registerUser } = require('./helpers');

let api;
let tokenA;
let tokenB;

before(async () => {
  api = await startTestServer();
  tokenA = (await registerUser(api, { email: 'a@example.com' })).token;
  tokenB = (await registerUser(api, { email: 'b@example.com' })).token;
});
after(stopTestServer);

const auth = (token) => ({ Authorization: `Bearer ${token}` });

test('task routes reject requests without a token', async () => {
  const res = await api.get('/api/tasks');
  assert.equal(res.status, 401);
});

test('create, read, update and delete a task (full CRUD)', async () => {
  const created = await api
    .post('/api/tasks')
    .set(auth(tokenA))
    .send({ title: 'Revise algebra', subject: 'Maths', priority: 'high', dueDate: '2026-12-20' });
  assert.equal(created.status, 201);
  assert.equal(created.body.title, 'Revise algebra');
  assert.equal(created.body.status, 'todo');
  const id = created.body._id;

  const fetched = await api.get(`/api/tasks/${id}`).set(auth(tokenA));
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.subject, 'Maths');

  const updated = await api
    .put(`/api/tasks/${id}`)
    .set(auth(tokenA))
    .send({ status: 'in-progress', priority: 'medium' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.status, 'in-progress');
  assert.equal(updated.body.priority, 'medium');

  const deleted = await api.delete(`/api/tasks/${id}`).set(auth(tokenA));
  assert.equal(deleted.status, 200);

  const gone = await api.get(`/api/tasks/${id}`).set(auth(tokenA));
  assert.equal(gone.status, 404);
});

test('create rejects missing title and invalid priority/status/date', async () => {
  const noTitle = await api.post('/api/tasks').set(auth(tokenA)).send({ subject: 'Maths' });
  assert.equal(noTitle.status, 400);

  const badPriority = await api
    .post('/api/tasks')
    .set(auth(tokenA))
    .send({ title: 'X', priority: 'urgent' });
  assert.equal(badPriority.status, 400);

  const badStatus = await api.post('/api/tasks').set(auth(tokenA)).send({ title: 'X', status: 'doing' });
  assert.equal(badStatus.status, 400);

  const badDate = await api.post('/api/tasks').set(auth(tokenA)).send({ title: 'X', dueDate: 'not-a-date' });
  assert.equal(badDate.status, 400);
});

test('users only see and change their own tasks', async () => {
  const created = await api.post('/api/tasks').set(auth(tokenA)).send({ title: 'Private task of A' });
  const id = created.body._id;

  const listB = await api.get('/api/tasks').set(auth(tokenB));
  assert.equal(listB.status, 200);
  assert.ok(!listB.body.some((t) => t._id === id));

  const readB = await api.get(`/api/tasks/${id}`).set(auth(tokenB));
  assert.equal(readB.status, 404);

  const updateB = await api.put(`/api/tasks/${id}`).set(auth(tokenB)).send({ title: 'Hacked' });
  assert.equal(updateB.status, 404);

  const deleteB = await api.delete(`/api/tasks/${id}`).set(auth(tokenB));
  assert.equal(deleteB.status, 404);
});

test('filters by status, priority and search text', async () => {
  await api.post('/api/tasks').set(auth(tokenB)).send({ title: 'Physics notes', subject: 'Physics', priority: 'low', status: 'todo' });
  await api.post('/api/tasks').set(auth(tokenB)).send({ title: 'Chemistry lab report', subject: 'Chemistry', priority: 'high', status: 'done' });
  await api.post('/api/tasks').set(auth(tokenB)).send({ title: 'Physics problems', subject: 'Physics', priority: 'high', status: 'todo' });

  const byStatus = await api.get('/api/tasks?status=done').set(auth(tokenB));
  assert.equal(byStatus.body.length, 1);
  assert.equal(byStatus.body[0].title, 'Chemistry lab report');

  const byPriority = await api.get('/api/tasks?priority=high').set(auth(tokenB));
  assert.equal(byPriority.body.length, 2);

  const bySearch = await api.get('/api/tasks?search=physics').set(auth(tokenB));
  assert.equal(bySearch.body.length, 2);

  const badFilter = await api.get('/api/tasks?status=doing').set(auth(tokenB));
  assert.equal(badFilter.status, 400);
});

test('stats counts by status, priority and overdue', async () => {
  const { token } = await registerUser(api, { email: 'stats@example.com' });
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  await api.post('/api/tasks').set(auth(token)).send({ title: 'Overdue task', priority: 'high', status: 'todo', dueDate: yesterday });
  await api.post('/api/tasks').set(auth(token)).send({ title: 'Future task', priority: 'low', status: 'in-progress', dueDate: tomorrow });
  await api.post('/api/tasks').set(auth(token)).send({ title: 'Finished late task', priority: 'medium', status: 'done', dueDate: yesterday });

  const res = await api.get('/api/tasks/stats').set(auth(token));
  assert.equal(res.status, 200);
  assert.equal(res.body.total, 3);
  assert.deepEqual(res.body.byStatus, { todo: 1, 'in-progress': 1, done: 1 });
  assert.deepEqual(res.body.byPriority, { low: 1, medium: 1, high: 1 });
  assert.equal(res.body.overdue, 1); // done tasks do not count as overdue
});

test('sorts tasks by due date, priority and created date', async () => {
  const { token } = await registerUser(api, { email: 'sort@example.com' });
  await api.post('/api/tasks').set(auth(token)).send({ title: 'Later low', priority: 'low', dueDate: '2027-01-10' });
  await api.post('/api/tasks').set(auth(token)).send({ title: 'Soon high', priority: 'high', dueDate: '2027-01-02' });
  await api.post('/api/tasks').set(auth(token)).send({ title: 'Middle medium', priority: 'medium', dueDate: '2027-01-05' });
  await api.post('/api/tasks').set(auth(token)).send({ title: 'No date task', priority: 'medium' });

  const byDueAsc = await api.get('/api/tasks?sort=dueDate&order=asc').set(auth(token));
  assert.equal(byDueAsc.status, 200);
  assert.deepEqual(
    byDueAsc.body.map((t) => t.title),
    ['Soon high', 'Middle medium', 'Later low', 'No date task'] // no due date goes last
  );

  const byDueDesc = await api.get('/api/tasks?sort=dueDate&order=desc').set(auth(token));
  assert.deepEqual(
    byDueDesc.body.map((t) => t.title),
    ['Later low', 'Middle medium', 'Soon high', 'No date task']
  );

  const byPriorityDesc = await api.get('/api/tasks?sort=priority&order=desc').set(auth(token));
  assert.equal(byPriorityDesc.body[0].priority, 'high');
  assert.equal(byPriorityDesc.body[byPriorityDesc.body.length - 1].priority, 'low');

  const byPriorityAsc = await api.get('/api/tasks?sort=priority&order=asc').set(auth(token));
  assert.equal(byPriorityAsc.body[0].priority, 'low');
  assert.equal(byPriorityAsc.body[byPriorityAsc.body.length - 1].priority, 'high');

  const newestFirst = await api.get('/api/tasks').set(auth(token)); // default sort
  assert.equal(newestFirst.body[0].title, 'No date task');
  const oldestFirst = await api.get('/api/tasks?sort=createdAt&order=asc').set(auth(token));
  assert.equal(oldestFirst.body[0].title, 'Later low');
});

test('rejects invalid sort and order values with 400', async () => {
  const badSort = await api.get('/api/tasks?sort=title').set(auth(tokenA));
  assert.equal(badSort.status, 400);

  const badOrder = await api.get('/api/tasks?sort=dueDate&order=sideways').set(auth(tokenA));
  assert.equal(badOrder.status, 400);
});

test('filters tasks by subject (case-insensitive, exact match)', async () => {
  const { token } = await registerUser(api, { email: 'subject@example.com' });
  await api.post('/api/tasks').set(auth(token)).send({ title: 'Algebra revision', subject: 'Maths' });
  await api.post('/api/tasks').set(auth(token)).send({ title: 'Geometry practice', subject: 'Maths' });
  await api.post('/api/tasks').set(auth(token)).send({ title: 'Optics notes', subject: 'Physics' });

  const maths = await api.get('/api/tasks?subject=maths').set(auth(token));
  assert.equal(maths.status, 200);
  assert.equal(maths.body.length, 2);
  assert.ok(maths.body.every((t) => t.subject === 'Maths'));

  const partial = await api.get('/api/tasks?subject=Math').set(auth(token));
  assert.equal(partial.body.length, 0); // exact match, not a substring search

  const none = await api.get('/api/tasks?subject=History').set(auth(token));
  assert.equal(none.body.length, 0);
});

test('stats include dueToday and completionPercentage', async () => {
  const { token } = await registerUser(api, { email: 'stats2@example.com' });
  const now = new Date();
  const dueToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59).toISOString();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  await api.post('/api/tasks').set(auth(token)).send({ title: 'Due today task', status: 'todo', dueDate: dueToday });
  await api.post('/api/tasks').set(auth(token)).send({ title: 'Done today task', status: 'done', dueDate: dueToday });
  await api.post('/api/tasks').set(auth(token)).send({ title: 'Overdue task', status: 'todo', dueDate: yesterday });
  await api.post('/api/tasks').set(auth(token)).send({ title: 'Next week task', status: 'done', dueDate: nextWeek });

  const res = await api.get('/api/tasks/stats').set(auth(token));
  assert.equal(res.status, 200);
  assert.equal(res.body.total, 4);
  assert.equal(res.body.dueToday, 1); // done tasks due today do not count
  assert.equal(res.body.overdue, 1);
  assert.equal(res.body.completionPercentage, 50); // 2 of 4 done

  // A brand-new user with no tasks gets 0%, not NaN or an error.
  const empty = await registerUser(api, { email: 'empty@example.com' });
  const emptyStats = await api.get('/api/tasks/stats').set(auth(empty.token));
  assert.equal(emptyStats.body.total, 0);
  assert.equal(emptyStats.body.dueToday, 0);
  assert.equal(emptyStats.body.completionPercentage, 0);
});
