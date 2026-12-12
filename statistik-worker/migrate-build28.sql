-- Build 28: Schlüssel-Zentrale. Idempotent (IF NOT EXISTS).
-- Build 28: Schlüssel-Zentrale – geprüfter Sponsor-Nachweis je Installation (nie das Token, nie der Schlüssel; kid = "k0042" oder "g<GitHub-Nummer>")
CREATE TABLE IF NOT EXISTS rang_k(rid TEXT PRIMARY KEY, kid TEXT NOT NULL DEFAULT '', kstate TEXT NOT NULL DEFAULT '', kinfo TEXT NOT NULL DEFAULT '', kbis TEXT NOT NULL DEFAULT '', kts INTEGER NOT NULL DEFAULT 0, kwechsel INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS rang_k_kid ON rang_k(kid);
