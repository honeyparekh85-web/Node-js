import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import request from 'supertest';

process.env.CLIENT_URL = 'http://localhost:5173';
const [{ default: app }, { default: Book }] = await Promise.all([
  import('../app.js'),
  import('../models/Book.js')
]);

let mongo;

before(async () => {
  mongo = await MongoMemoryReplSet.create({
    binary: { version: '7.0.14' },
    replSet: { count: 1 }
  });
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

test('books support create, read, update, and delete on legacy and /api routes', async () => {
  const root = await request(app).get('/');
  assert.equal(root.status, 200);
  assert.equal(root.body.name, 'Book Store API');

  const health = await request(app).get('/health');
  assert.equal(health.status, 200);
  assert.deepEqual(health.body, { status: 'ok' });

  const invalidBook = await request(app).post('/books').send({
    title: '',
    author: 'Test Author',
    price: -1,
    category: 'Fiction'
  });
  assert.equal(invalidBook.status, 400);

  const createdBook = await request(app).post('/books').send({
    title: 'The API Book',
    author: 'Test Author',
    price: 250,
    category: 'Finance',
    stock: 15,
    published: true,
    rating: 4.5
  });
  assert.equal(createdBook.status, 201);
  assert.equal(createdBook.body.title, 'The API Book');
  assert.equal(createdBook.body.stock, 15);
  const bookId = createdBook.body._id;

  const listedBooks = await request(app).get('/api/books');
  assert.equal(listedBooks.status, 200);
  assert.equal(listedBooks.body.length, 1);
  assert.equal(listedBooks.body[0]._id, bookId);

  const details = await request(app).get(`/api/books/${bookId}`);
  assert.equal(details.status, 200);
  assert.equal(details.body.author, 'Test Author');

  const invalidId = await request(app).get('/books/not-a-valid-id');
  assert.equal(invalidId.status, 400);

  const updatedBook = await request(app).patch(`/api/books/${bookId}`).send({
    price: 300,
    stock: 10,
    unexpectedField: 'ignored'
  });
  assert.equal(updatedBook.status, 200);
  assert.equal(updatedBook.body.price, 300);
  assert.equal(updatedBook.body.stock, 10);
  assert.equal(updatedBook.body.unexpectedField, undefined);

  const invalidUpdate = await request(app).put(`/books/${bookId}`).send({ rating: 6 });
  assert.equal(invalidUpdate.status, 400);

  const deletedBook = await request(app).delete(`/api/books/${bookId}`);
  assert.equal(deletedBook.status, 200);
  assert.equal(deletedBook.body.message, 'Book Deleted Successfully');

  const missingBook = await request(app).get(`/books/${bookId}`);
  assert.equal(missingBook.status, 404);
  assert.equal(await Book.countDocuments(), 0);
});

test('malformed JSON, disallowed origins, and unknown routes return errors', async () => {
  const malformedJson = await request(app)
    .post('/api/books')
    .set('Content-Type', 'application/json')
    .send('{');
  assert.equal(malformedJson.status, 400);
  assert.equal(malformedJson.body.message, 'Request body must be valid JSON.');

  const deniedOrigin = await request(app)
    .get('/health')
    .set('Origin', 'https://not-allowed.example');
  assert.equal(deniedOrigin.status, 403);

  const missingRoute = await request(app).get('/api/not-a-route');
  assert.equal(missingRoute.status, 404);
  assert.match(missingRoute.body.message, /Route not found/);
});
