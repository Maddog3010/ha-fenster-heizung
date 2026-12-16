-- Build 29: Tickets statt Support-Chat. Idempotent (IF NOT EXISTS).
-- Zugang je Installation: nur der Hash des Geheimnisses
CREATE TABLE IF NOT EXISTS tinst(inst TEXT PRIMARY KEY, sh TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY, inst TEXT NOT NULL, tier TEXT NOT NULL DEFAULT 'free', name TEXT NOT NULL DEFAULT '', subject TEXT NOT NULL, cat TEXT NOT NULL DEFAULT 'frage',
  status TEXT NOT NULL DEFAULT 'offen', created INTEGER NOT NULL, updated INTEGER NOT NULL, last_user INTEGER NOT NULL DEFAULT 0, last_dev INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS tickets_inst ON tickets(inst);
CREATE INDEX IF NOT EXISTS tickets_status ON tickets(status);
CREATE TABLE IF NOT EXISTS ticket_msgs(tid TEXT NOT NULL, n INTEGER NOT NULL, who TEXT NOT NULL, text TEXT NOT NULL DEFAULT '', ts INTEGER NOT NULL, img TEXT NOT NULL DEFAULT '', diag TEXT NOT NULL DEFAULT '',
  PRIMARY KEY(tid, n));
