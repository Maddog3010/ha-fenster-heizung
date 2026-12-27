-- Build 34: Reiter „Abrechnungen“ – Support der Tablet-App „Abrechnungen im Plus“ in eigenen Tabellen (app_*). Kann mehrfach laufen.
CREATE TABLE IF NOT EXISTS app_inst(inst TEXT PRIMARY KEY, sh TEXT NOT NULL, created INTEGER NOT NULL, gesperrt INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS app_tickets(id TEXT PRIMARY KEY, inst TEXT NOT NULL, subject TEXT NOT NULL, cat TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'offen', version TEXT NOT NULL DEFAULT '', geraet TEXT NOT NULL DEFAULT '{}',
  fixed TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS app_tickets_inst ON app_tickets(inst);
CREATE INDEX IF NOT EXISTS app_tickets_updated ON app_tickets(updated);
CREATE TABLE IF NOT EXISTS app_msgs(tid TEXT NOT NULL, n INTEGER NOT NULL, who TEXT NOT NULL, text TEXT NOT NULL DEFAULT '', ts INTEGER NOT NULL, img TEXT NOT NULL DEFAULT '', nonce TEXT NOT NULL DEFAULT '', PRIMARY KEY(tid, n));
CREATE INDEX IF NOT EXISTS app_msgs_ts ON app_msgs(ts);
