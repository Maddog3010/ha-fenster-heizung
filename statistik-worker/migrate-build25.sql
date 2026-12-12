-- Build 25: Rangliste der Erfolge. Einmal auf der bestehenden Datenbank ausführen (neue Installationen nutzen schema.sql). Mehrfach ausführen schadet nicht.
--   npx wrangler d1 execute stats --remote --file=migrate-build25.sql
CREATE TABLE IF NOT EXISTS rang(rid TEXT PRIMARY KEY, name TEXT NOT NULL, nkey TEXT NOT NULL, nclient TEXT NOT NULL DEFAULT '', nfix INTEGER NOT NULL DEFAULT 0, nflag INTEGER NOT NULL DEFAULT 0,
  punkte INTEGER NOT NULL, erfolge INTEGER NOT NULL, geheim INTEGER NOT NULL DEFAULT 0, stufen TEXT NOT NULL, tier TEXT NOT NULL, start TEXT NOT NULL, version TEXT NOT NULL,
  erst INTEGER NOT NULL, zuletzt INTEGER NOT NULL, versteckt INTEGER NOT NULL DEFAULT 0, verdacht INTEGER NOT NULL DEFAULT 0, geprueft INTEGER NOT NULL DEFAULT 0, gesperrt INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS rang_punkte ON rang(punkte DESC);
CREATE INDEX IF NOT EXISTS rang_nkey ON rang(nkey);
