-- Only for a missing schema on a previously created D1 DB; safe to run on the existing DB.
-- No DROP/DELETE/UPDATE of the existing total or sessions.
CREATE TABLE IF NOT EXISTS counters (id INTEGER PRIMARY KEY CHECK(id=1), total INTEGER NOT NULL DEFAULT 0);
INSERT OR IGNORE INTO counters (id,total) VALUES (1,0);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY) WITHOUT ROWID;
CREATE TRIGGER IF NOT EXISTS count_session AFTER INSERT ON sessions
BEGIN
  UPDATE counters SET total=total+1 WHERE id=1;
END;
