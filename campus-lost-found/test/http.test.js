process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');

test('invalid registration input returns a client error', async (t) => {
  const server = app.listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'student@example.edu', password: 'a-secure-password' })
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Name is required.' });
});

test('invalid contact input returns a client error', async (t) => {
  const server = app.listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Student', email: 'not-an-email', subject: 'Help', message: 'Please help me.' })
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Enter a valid email address.' });
});
