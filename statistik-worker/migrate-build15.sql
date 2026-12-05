-- Build 15: komplettes Fehlerprotokoll je Nutzer. Einmal auf der bestehenden Datenbank ausführen (neue Installationen nutzen schema.sql). Mehrfach ausführen schadet nicht.
--   npx wrangler d1 execute stats --remote --file=migrate-build15.sql
-- Eine Datei pro Kennung, höchstens einmal am Tag, 30 Tage aufbewahrt
CREATE TABLE IF NOT EXISTS err_logs(rid TEXT PRIMARY KEY, day TEXT NOT NULL, ts INTEGER NOT NULL, version TEXT NOT NULL, channel TEXT NOT NULL,
  ha TEXT, n INTEGER NOT NULL, size INTEGER NOT NULL, fps TEXT, data TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS err_logs_day ON err_logs(day);
