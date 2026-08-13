// db/database.js
// Sets up the SQLite database connection and creates all tables if they
// do not already exist. Using better-sqlite3 keeps everything synchronous
// and simple, which is ideal for a small school-scale voting system.

const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, 'voting.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  index_number  TEXT NOT NULL UNIQUE,
  full_name     TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'voter' CHECK (role IN ('voter', 'management')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL UNIQUE,
  description TEXT
);

CREATE TABLE IF NOT EXISTS candidates (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  manifesto   TEXT,
  photo_url   TEXT
);

-- One row per (user, category). This is what makes "one vote per category"
-- and "change your vote once" enforceable at the data layer, not just in
-- application code.
CREATE TABLE IF NOT EXISTS votes (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id     INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  candidate_id    INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  change_used     INTEGER NOT NULL DEFAULT 0, -- 0 = original vote still stands / no change used
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, category_id)
);

-- Every rejected vote attempt (e.g. trying to change a vote a second time)
-- is logged here so management can see how many were rejected and why.
CREATE TABLE IF NOT EXISTS rejected_votes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  reason      TEXT NOT NULL,
  attempted_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

module.exports = db;
