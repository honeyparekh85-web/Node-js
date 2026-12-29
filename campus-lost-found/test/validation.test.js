const test = require('node:test');
const assert = require('node:assert/strict');
const { email, itemInput, text } = require('../src/utils/validation');

test('trims and validates ordinary text fields', () => {
  assert.equal(text('  Sam Student  ', 'Name', 2, 80), 'Sam Student');
  assert.throws(() => text('x', 'Name', 2, 80), /Name must be/);
  assert.throws(() => text('z'.repeat(81), 'Name', 2, 80), /Name must be/);
});

test('normalizes valid email and rejects malformed addresses', () => {
  assert.equal(email(' Student@Example.edu '), 'student@example.edu');
  assert.throws(() => email('not-an-email'), /valid email/);
});

test('accepts a complete report and rejects invalid category, status, and future date', () => {
  const report = itemInput({
    title: 'Blue notebook',
    description: 'A blue spiral notebook with a campus sticker.',
    category: 'Books & stationery',
    location: 'Main library, first floor',
    date: '2024-09-10',
    status: 'Lost'
  });
  assert.equal(report.title, 'Blue notebook');
  assert.equal(report.status, 'Lost');
  assert.ok(report.date instanceof Date);

  assert.throws(() => itemInput({
    title: 'Blue notebook', description: 'A sufficiently long item description.',
    category: 'Other things', location: 'Library', date: '2024-09-10', status: 'Lost'
  }), /Choose a category/);

  assert.throws(() => itemInput({
    title: 'Blue notebook', description: 'A sufficiently long item description.',
    category: 'Other', location: 'Library', date: '2024-09-10', status: 'Missing'
  }), /Choose Lost, Found, or Returned/);

  const tomorrow = new Date(Date.now() + 2 * 86400000).toISOString();
  assert.throws(() => itemInput({
    title: 'Blue notebook', description: 'A sufficiently long item description.',
    category: 'Other', location: 'Library', date: tomorrow, status: 'Lost'
  }), /not in the future/);
});
