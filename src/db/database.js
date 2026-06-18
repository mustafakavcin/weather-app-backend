const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '../../weather.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS weather_records (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      location_query TEXT NOT NULL,
      location_name  TEXT NOT NULL,
      latitude       REAL NOT NULL,
      longitude      REAL NOT NULL,
      country_code   TEXT,
      date_from      TEXT NOT NULL,
      date_to        TEXT NOT NULL,
      weather_data   TEXT NOT NULL,
      notes          TEXT,
      created_at     TEXT DEFAULT (datetime('now')),
      updated_at     TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_location_name ON weather_records(location_name);
    CREATE INDEX IF NOT EXISTS idx_dates ON weather_records(date_from, date_to);
  `);
}

module.exports = { getDb };
