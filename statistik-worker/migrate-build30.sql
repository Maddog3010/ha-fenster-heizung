-- Build 30 (next2 N1.6): Messpunkte der Oberfläche je Tag, Installation und Gerät. Idempotent (IF NOT EXISTS).
CREATE TABLE IF NOT EXISTS mess(day TEXT NOT NULL, id TEXT NOT NULL, version TEXT NOT NULL, dev TEXT NOT NULL, laden INTEGER NOT NULL DEFAULT 0,
  neu_alt REAL NOT NULL DEFAULT 0, neu_n2 REAL NOT NULL DEFAULT 0, fehler INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day, id, dev));
CREATE INDEX IF NOT EXISTS mess_version ON mess(version);
