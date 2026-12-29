const categories = ['Electronics', 'Books & stationery', 'Bags', 'Clothing', 'Keys & cards', 'ID & documents', 'Accessories', 'Other'];
const statuses = ['Lost', 'Found', 'Returned'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class InputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InputError';
  }
}

function text(value, label, min, max) {
  if (typeof value !== 'string') throw new InputError(`${label} is required.`);
  const clean = value.trim();
  if (clean.length < min || clean.length > max) throw new InputError(`${label} must be ${min}–${max} characters.`);
  return clean;
}

function email(value) {
  const clean = text(value, 'Email', 5, 254).toLowerCase();
  if (!emailPattern.test(clean)) throw new InputError('Enter a valid email address.');
  return clean;
}

function itemInput(body) {
  const title = text(body.title, 'Title', 3, 100);
  const description = text(body.description, 'Description', 10, 2000);
  const category = text(body.category, 'Category', 2, 50);
  const location = text(body.location, 'Location', 2, 120);
  const status = text(body.status, 'Status', 3, 8);
  const date = new Date(body.date);
  if (!Number.isFinite(date.getTime()) || date.getTime() > Date.now() + 86400000) {
    throw new InputError('Choose a valid date that is not in the future.');
  }
  if (!statuses.includes(status)) throw new InputError('Choose Lost, Found, or Returned as the status.');
  if (!categories.includes(category)) throw new InputError('Choose a category from the list.');
  return { title, description, category, location, date, status };
}

module.exports = { text, email, itemInput, categories, statuses, InputError };
