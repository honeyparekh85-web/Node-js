const test = require('node:test');
const assert = require('node:assert/strict');
const { validateCredentials } = require('../controllers/authController');
const { validateArticle } = require('../controllers/articleController');

test('registration normalizes email and accepts valid account details', () => {
  const result = validateCredentials({
    username: '  Riley  ',
    email: '  Riley.Example@Campus.test ',
    password: 'a safe sample password'
  }, true);

  assert.deepEqual(result.issues, []);
  assert.equal(result.cleanUsername, 'Riley');
  assert.equal(result.cleanEmail, 'riley.example@campus.test');
});

test('credentials reject missing, malformed, and overlong values', () => {
  const short = validateCredentials({ username: 'A', email: 'nope', password: 'tiny' }, true);
  assert.equal(short.issues.length, 3);

  const longPassword = validateCredentials({
    email: 'reader@example.test',
    password: 'x'.repeat(129)
  }, false);
  assert.ok(longPassword.issues.some((issue) => issue.includes('Password')));
});

test('article validation trims accepted content and enforces length limits', () => {
  const valid = validateArticle({ title: '  A campus note  ', content: `  ${'A thoughtful first story. '.repeat(2)}  ` });
  assert.equal(valid.error, undefined);
  assert.equal(valid.title, 'A campus note');
  assert.equal(valid.content, 'A thoughtful first story. A thoughtful first story.');

  assert.match(validateArticle({ title: 'No', content: 'Too short' }).error, /Title/);
  assert.match(validateArticle({ title: 'Ready title', content: 'x'.repeat(20001) }).error, /20,000/);
});
