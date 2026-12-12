-- Build 27: Wochenwerte der Rangliste. Einmal auf der bestehenden Datenbank ausführen (neue Installationen nutzen schema.sql):
--   npx wrangler d1 execute stats --remote --file=migrate-build27.sql
CREATE TABLE IF NOT EXISTS rang_wk(rid TEXT NOT NULL, wk TEXT NOT NULL, p0 INTEGER NOT NULL, p1 INTEGER NOT NULL, PRIMARY KEY(rid, wk));   -- je Woche (Montag): Punkte bei der ersten und der letzten Meldung
