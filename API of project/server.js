import 'dotenv/config';
import { connectDatabase } from './config/db.js';
import app from './app.js';

const port = Number(process.env.PORT) || 1000;
connectDatabase()
  .then(() => app.listen(port, () => console.log(`Book Store API listening on port ${port}`)))
  .catch((error) => {
    console.error('Unable to start the Book Store API:', error);
    process.exitCode = 1;
  });
