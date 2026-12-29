# Campus Journal

A server-rendered Blog Management System built with Express, EJS, MongoDB, and Mongoose. Members can publish articles and join comment conversations; administrators have a separate workspace for managing members, articles, and comments.

## Requirements

- Node.js 18 or newer
- MongoDB Community Server running locally, or a MongoDB connection URI

## Install and run

1. Open a terminal in this `Exam` folder and install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env`. Set `MONGODB_URI` and replace `JWT_SECRET` with a random value of at least 32 characters. Keep `.env` private; it is ignored by Git.

3. Start MongoDB. For a local installation, the example URI is `mongodb://127.0.0.1:27017/campus_journal`.

4. Create an administrator by setting `ADMIN_USERNAME`, `ADMIN_EMAIL`, and a private `ADMIN_PASSWORD` (12–128 characters) in `.env`, then run:

   ```sh
   npm run seed:admin
   ```

   The seed script creates a new administrator only. It refuses to modify an existing account or use incomplete credentials. Remove the seed password from `.env` after the one-time setup if you prefer.

5. Start the website:

   ```sh
   npm start
   ```

   Visit `http://localhost:3000`. For development with automatic restarts, use `npm run dev`.

For production, set `NODE_ENV=production` (which enables secure cookies), use HTTPS, use a unique strong `JWT_SECRET`, and restrict database network access.

## Areas and routes

- Public: `/`, `/articles`, `/articles/:id`, `/login`, `/register`
- Member: `/my/articles`, `/articles/new`, `/articles/:id/edit`; story and comment actions are limited to their owners
- Admin: `/admin`, `/admin/users`, `/admin/articles`, `/admin/comments`

Public registration always creates a regular member. Admin permissions are reloaded from MongoDB for each request. The session JWT is stored in an HTTP-only, SameSite=Lax cookie. User passwords are hashed with bcrypt; password hashes are excluded from normal queries and JSON output.

## Checks

```sh
npm test
npm run check
```

The focused unit tests cover account and article input validation. The app’s database-backed pages and seed process require a reachable MongoDB instance; no live integration check is included.
