# Campus Journal

A simple blog app built with Node.js, Express, EJS, and MongoDB.

Users can write articles and comments. Admins can manage users, articles, and comments.

## Run it

1. Install [Node.js](https://nodejs.org/) and start MongoDB.
2. In this folder, install the packages:

   ```sh
   npm install
   ```

3. Copy `.env.example` to `.env`. Set your MongoDB address and a private `JWT_SECRET` with at least 32 characters.
4. To create an admin, set `ADMIN_USERNAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env`, then run:

   ```sh
   npm run seed:admin
   ```

5. Start the website:

   ```sh
   npm start
   ```

6. Visit `http://localhost:3000`. Sign in at `/login`; admins go to `/admin`.

## Main pages

- `/` — Home
- `/articles` — Browse articles
- `/my/articles` — Your articles
- `/articles/new` — Write an article
- `/register` — Create an account
- `/admin` — Admin dashboard

## Tests

```sh
npm test
```
