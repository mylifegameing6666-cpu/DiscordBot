const Database = require('better-sqlite3');
const fs = require('node:fs');
const path = require('node:path');
const dbPath = process.env.DATABASE_PATH || './data/app.sqlite';
fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS schedules (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id TEXT NOT NULL, guild_id TEXT NOT NULL, channel_id TEXT NOT NULL,
 content TEXT NOT NULL DEFAULT '', embed_json TEXT, attachment_path TEXT,
 run_at TEXT NOT NULL, recurrence TEXT NOT NULL DEFAULT 'once',
 timezone TEXT NOT NULL DEFAULT 'Asia/Tokyo', status TEXT NOT NULL DEFAULT 'pending',
 last_error TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_schedules_due ON schedules(status, run_at);
CREATE TABLE IF NOT EXISTS audit_log (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, action TEXT NOT NULL,
 detail TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);
module.exports = db;
