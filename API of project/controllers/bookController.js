import mongoose from 'mongoose';
import Book from '../models/Book.js';

const editableFields = ['title', 'author', 'price', 'category', 'stock', 'published', 'rating'];

export async function listBooks(req, res, next) {
  try {
    const books = await Book.find().sort({ title: 1 });
    res.json(books);
  } catch (error) {
    next(error);
  }
}

export async function getBook(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'The book ID is invalid.' });
    }

    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found.' });
    res.json(book);
  } catch (error) {
    next(error);
  }
}

export async function createBook(req, res, next) {
  try {
    const validationError = validateBookInput(req.body, true);
    if (validationError) return res.status(400).json({ message: validationError });

    const book = await Book.create(selectEditableFields(req.body));
    res.status(201).json(book);
  } catch (error) {
    next(error);
  }
}

export async function updateBook(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'The book ID is invalid.' });
    }

    const updates = selectEditableFields(req.body);
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'Provide at least one valid book field to update.' });
    }

    const validationError = validateBookInput(updates, false);
    if (validationError) return res.status(400).json({ message: validationError });

    const book = await Book.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: 'after',
      runValidators: true
    });
    if (!book) return res.status(404).json({ message: 'Book not found.' });
    res.json(book);
  } catch (error) {
    next(error);
  }
}

export async function deleteBook(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'The book ID is invalid.' });
    }

    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found.' });
    res.json({ message: 'Book Deleted Successfully' });
  } catch (error) {
    next(error);
  }
}

function selectEditableFields(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {};
  return Object.fromEntries(editableFields
    .filter((field) => Object.hasOwn(body, field))
    .map((field) => [field, body[field]]));
}

function validateBookInput(book, creating) {
  if (!book || typeof book !== 'object' || Array.isArray(book)) {
    return 'Request body must be a JSON object.';
  }

  for (const field of ['title', 'author', 'category']) {
    if (creating || Object.hasOwn(book, field)) {
      if (typeof book[field] !== 'string' || !book[field].trim()) {
        return `${field} must be non-empty text.`;
      }
    }
  }

  for (const field of ['price', 'stock', 'rating']) {
    if ((creating && ['price', 'stock'].includes(field)) || Object.hasOwn(book, field)) {
      if (typeof book[field] !== 'number' || !Number.isFinite(book[field])) {
        return `${field} must be a number.`;
      }
      if (book[field] < 0) return `${field} cannot be negative.`;
    }
  }

  if (Object.hasOwn(book, 'stock') && !Number.isInteger(book.stock)) {
    return 'stock must be a whole number.';
  }
  if (Object.hasOwn(book, 'rating') && book.rating > 5) {
    return 'rating cannot be greater than 5.';
  }
  if (Object.hasOwn(book, 'published') && typeof book.published !== 'boolean') {
    return 'published must be true or false.';
  }

  return null;
}
