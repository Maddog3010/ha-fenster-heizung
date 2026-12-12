-- Build 20: Sponsor-Stufe je Installation (none | sponsor | max), ab Schema 4 der Versions-Statistik.
-- Einmal auf der bestehenden Datenbank ausführen (neue Installationen nutzen schema.sql), VOR dem Veröffentlichen der Integration:
--   npx wrangler d1 execute stats --remote --file=migrate-build20.sql
-- Nur einmal nötig – ein zweiter Lauf meldet „duplicate column name: tier“, schadet aber nicht.
ALTER TABLE installs ADD COLUMN tier TEXT;
ALTER TABLE daily ADD COLUMN tier TEXT;
