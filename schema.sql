CREATE TABLE IF NOT EXISTS signups (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT, markets TEXT, consent INTEGER DEFAULT 0, src TEXT, ref TEXT, created TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY, src TEXT, ref TEXT, path TEXT, country TEXT, created TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS actuals (k TEXT PRIMARY KEY, actual TEXT, updated TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS push_subs (endpoint TEXT PRIMARY KEY, sub TEXT NOT NULL, markets TEXT, created TEXT DEFAULT (datetime('now')), updated TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS push_sent (k TEXT PRIMARY KEY, created TEXT DEFAULT (datetime('now')));
