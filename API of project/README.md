# Book Store API

A simple Node.js, Express, and MongoDB API for managing books.

## Start the API

1. Install packages:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env`. Make sure MongoDB is running.
3. Start the server:

   ```bash
   npm run dev
   ```

The API runs at `http://localhost:1000`.

## Book endpoints

Use `/books` or `/api/books`.

| Method | URL | Action |
|---|---|---|
| GET | `/books` | List books |
| GET | `/books/:id` | Get one book |
| POST | `/books` | Add a book |
| PUT | `/books/:id` | Update a book |
| PATCH | `/books/:id` | Partially update a book |
| DELETE | `/books/:id` | Delete a book |

Example book:

```json
{
  "title": "Book title",
  "author": "Author name",
  "price": 299,
  "category": "Fiction",
  "stock": 5,
  "published": true,
  "rating": 4.5
}
```

Run the API tests with `npm test`.
