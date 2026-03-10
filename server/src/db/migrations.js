// Database migrations module
// This file can be extended for future schema changes

import db, { runMigrations } from './database.js';

export function migrate() {
  runMigrations();
  console.log('All migrations applied successfully');
}

export default { migrate };
