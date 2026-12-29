# Campus Lost & Found

A simple campus website for reporting lost items and posting found items. Students can search reports and manage their own posts. Admins can manage reports, accounts, and contact messages.

## Built with

Node.js, Express, MongoDB, Bootstrap, HTML, CSS, and JavaScript. Passwords are hashed with bcrypt; login sessions are stored in MongoDB.

## Features

- Browse and search lost and found reports
- Create an account, sign in, and manage your profile
- Add, edit, and delete your own reports
- Admin dashboard for reports, members, and contact messages
- About and Contact pages

## Run the project

You need Node.js 20.19+ and MongoDB running locally, or a MongoDB Atlas connection string.

1. Open a terminal in this folder and install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env`. Set `MONGODB_URI` and a random `SESSION_SECRET` of at least 32 characters.
3. Start the website:

   ```sh
   npm start
   ```

4. Open [http://localhost:3000](http://localhost:3000). Create a student account at `/register`.

## Create an admin account

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (at least 12 characters) in `.env`, then run:

```sh
npm run seed:admin
```

Sign in at `/admin/login`. Admin accounts are not created automatically.

## Tests

```sh
npm test
```

## Main folders

```text
src/       Express app, routes, models, and middleware
views/     HTML pages
public/    CSS and browser JavaScript
scripts/   Admin setup script
test/      Automated tests
```

