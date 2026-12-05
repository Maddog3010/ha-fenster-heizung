-- Build 16: Screenshots in Umfragen. Einmal auf der bestehenden Datenbank ausführen (neue Installationen nutzen schema.sql). Mehrfach ausführen schadet nicht.
--   npx wrangler d1 execute stats --remote --file=migrate-build16.sql
CREATE TABLE IF NOT EXISTS survey_images(id TEXT PRIMARY KEY, mime TEXT NOT NULL, data TEXT NOT NULL, created TEXT NOT NULL);
