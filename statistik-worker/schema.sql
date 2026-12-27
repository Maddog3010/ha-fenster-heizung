CREATE TABLE IF NOT EXISTS installs(id TEXT PRIMARY KEY, first_day TEXT NOT NULL, last_day TEXT NOT NULL,
  version TEXT NOT NULL, channel TEXT NOT NULL, last_ts INTEGER NOT NULL, modules TEXT, ha TEXT, tier TEXT);   -- tier ab Build 20: none | sponsor | max
CREATE TABLE IF NOT EXISTS daily(day TEXT NOT NULL, id TEXT NOT NULL, version TEXT NOT NULL, channel TEXT NOT NULL,
  modules TEXT, tier TEXT, PRIMARY KEY(day, id));   -- modules ab Build 11, tier ab Build 20
CREATE INDEX IF NOT EXISTS daily_id ON daily(id);
-- Fehler-Statistik (Build 3): gleiche Fehler = eine Gruppe (Fingerabdruck), Treffer je Tag, Kennung und Fehler
CREATE TABLE IF NOT EXISTS err_groups(fp TEXT PRIMARY KEY, src TEXT NOT NULL, mod TEXT NOT NULL, kind TEXT NOT NULL, where_ TEXT,
  msg TEXT, first_day TEXT NOT NULL, last_day TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'offen', fixed_in TEXT, issue INTEGER, status_day TEXT,
  chain TEXT);   -- chain ab Build 12
CREATE TABLE IF NOT EXISTS err_hits(day TEXT NOT NULL, fp TEXT NOT NULL, rid TEXT NOT NULL, version TEXT NOT NULL, channel TEXT NOT NULL,
  ha TEXT, n INTEGER NOT NULL, dev TEXT, PRIMARY KEY(day, fp, rid));   -- dev ab Build 12
CREATE INDEX IF NOT EXISTS err_hits_fp ON err_hits(fp);
CREATE INDEX IF NOT EXISTS err_hits_rid ON err_hits(rid);
CREATE TABLE IF NOT EXISTS err_reporters(rid TEXT PRIMARY KEY, last_ts INTEGER NOT NULL, last_day TEXT NOT NULL);
-- Build 6: eine Zeile je Tag und Kennung, auch ohne Fehler („0 Fehler“) – Grundlage für Fehlerquote und Fehler je Modul
CREATE TABLE IF NOT EXISTS err_days(day TEXT NOT NULL, rid TEXT NOT NULL, version TEXT NOT NULL, channel TEXT NOT NULL, ha TEXT,
  mods TEXT, PRIMARY KEY(day, rid));
CREATE INDEX IF NOT EXISTS err_days_ver ON err_days(version);
-- Build 8: Fehler zusammenführen („fp gehört zu into_fp“), Trennen = Zeile löschen
CREATE TABLE IF NOT EXISTS err_merge(fp TEXT PRIMARY KEY, into_fp TEXT NOT NULL, day TEXT NOT NULL);
-- Build 10: eine Zeile Zusammenfassung pro Tag (ohne Kennungen), 2 Jahre aufbewahrt
CREATE TABLE IF NOT EXISTS snap(day TEXT PRIMARY KEY, a30 INTEGER, a7 INTEGER, beta INTEGER, newest TEXT, newest_share INTEGER, rep INTEGER, quote REAL, clean REAL, src TEXT);
-- Build 13: Zähler je Tag und Art (ohne Kennungen, 400 Tage) und letzter nächtlicher Lauf
CREATE TABLE IF NOT EXISTS sys(day TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(day, kind));
CREATE TABLE IF NOT EXISTS syskv(k TEXT PRIMARY KEY, v TEXT);
-- Build 14: Umfragen und Antworten (Antworten mit eigenem Zufallscode je Umfrage, 12 Monate nach Ende gelöscht)
CREATE TABLE IF NOT EXISTS surveys(id TEXT PRIMARY KEY, title TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'entwurf', questions TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'alle', module TEXT NOT NULL DEFAULT '', from_day TEXT, to_day TEXT, popup INTEGER NOT NULL DEFAULT 1,
  results INTEGER NOT NULL DEFAULT 0, rev INTEGER NOT NULL DEFAULT 1, created TEXT NOT NULL, changed TEXT NOT NULL, ended TEXT);
CREATE TABLE IF NOT EXISTS answers(sid TEXT NOT NULL, rid TEXT NOT NULL, day TEXT NOT NULL, ts INTEGER NOT NULL, version TEXT NOT NULL,
  channel TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(sid, rid));
-- Build 15: komplettes Fehlerprotokoll je Nutzer (eine Datei je Kennung, höchstens einmal am Tag, 30 Tage aufbewahrt)
CREATE TABLE IF NOT EXISTS err_logs(rid TEXT PRIMARY KEY, day TEXT NOT NULL, ts INTEGER NOT NULL, version TEXT NOT NULL, channel TEXT NOT NULL,
  ha TEXT, n INTEGER NOT NULL, size INTEGER NOT NULL, fps TEXT, data TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS err_logs_day ON err_logs(day);
-- Build 16: Screenshots in Umfragen
CREATE TABLE IF NOT EXISTS survey_images(id TEXT PRIMARY KEY, mime TEXT NOT NULL, data TEXT NOT NULL, created TEXT NOT NULL);

-- Build 25: Rangliste der Erfolge (freiwillig, Zufallskennung nur für die Rangliste; ohne Meldung 12 Monate lang wird der Eintrag gelöscht)
CREATE TABLE IF NOT EXISTS rang(rid TEXT PRIMARY KEY, name TEXT NOT NULL, nkey TEXT NOT NULL, nclient TEXT NOT NULL DEFAULT '', nfix INTEGER NOT NULL DEFAULT 0, nflag INTEGER NOT NULL DEFAULT 0,
  punkte INTEGER NOT NULL, erfolge INTEGER NOT NULL, geheim INTEGER NOT NULL DEFAULT 0, stufen TEXT NOT NULL, tier TEXT NOT NULL, start TEXT NOT NULL, version TEXT NOT NULL,
  erst INTEGER NOT NULL, zuletzt INTEGER NOT NULL, versteckt INTEGER NOT NULL DEFAULT 0, verdacht INTEGER NOT NULL DEFAULT 0, geprueft INTEGER NOT NULL DEFAULT 0, gesperrt INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS rang_punkte ON rang(punkte DESC);
CREATE INDEX IF NOT EXISTS rang_nkey ON rang(nkey);

-- Build 27: Wochenwerte der Rangliste (für „Aufsteiger des Monats“ und den Pfeil beim Platz; 12 Monate)
CREATE TABLE IF NOT EXISTS rang_wk(rid TEXT NOT NULL, wk TEXT NOT NULL, p0 INTEGER NOT NULL, p1 INTEGER NOT NULL, PRIMARY KEY(rid, wk));   -- je Woche (Montag): Punkte bei der ersten und der letzten Meldung

-- Build 28: Schlüssel-Zentrale – geprüfter Sponsor-Nachweis je Installation (nie das Token, nie der Schlüssel; kid = "k0042" oder "g<GitHub-Nummer>")
CREATE TABLE IF NOT EXISTS rang_k(rid TEXT PRIMARY KEY, kid TEXT NOT NULL DEFAULT '', kstate TEXT NOT NULL DEFAULT '', kinfo TEXT NOT NULL DEFAULT '', kbis TEXT NOT NULL DEFAULT '', kts INTEGER NOT NULL DEFAULT 0, kwechsel INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS rang_k_kid ON rang_k(kid);
-- Build 19: Wünsche & Abstimmung (Sponsor-Lounge 2.0, Seite „Mitreden“)
CREATE TABLE IF NOT EXISTS wishes(id TEXT PRIMARY KEY, text TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'neu', rid TEXT NOT NULL DEFAULT '', mx INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL, done_in TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS wvotes(wid TEXT NOT NULL, rid TEXT NOT NULL, w INTEGER NOT NULL DEFAULT 1, ts INTEGER NOT NULL, PRIMARY KEY(wid, rid));
CREATE INDEX IF NOT EXISTS wishes_status ON wishes(status);
CREATE INDEX IF NOT EXISTS wishes_rid ON wishes(rid);
-- Zugang je Installation: nur der Hash des Geheimnisses
CREATE TABLE IF NOT EXISTS tinst(inst TEXT PRIMARY KEY, sh TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY, inst TEXT NOT NULL, tier TEXT NOT NULL DEFAULT 'free', name TEXT NOT NULL DEFAULT '', subject TEXT NOT NULL, cat TEXT NOT NULL DEFAULT 'frage',
  status TEXT NOT NULL DEFAULT 'offen', created INTEGER NOT NULL, updated INTEGER NOT NULL, last_user INTEGER NOT NULL DEFAULT 0, last_dev INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS tickets_inst ON tickets(inst);
CREATE INDEX IF NOT EXISTS tickets_status ON tickets(status);
CREATE TABLE IF NOT EXISTS ticket_msgs(tid TEXT NOT NULL, n INTEGER NOT NULL, who TEXT NOT NULL, text TEXT NOT NULL DEFAULT '', ts INTEGER NOT NULL, img TEXT NOT NULL DEFAULT '', diag TEXT NOT NULL DEFAULT '',
  PRIMARY KEY(tid, n));

-- Build 30 (next2 N1.6): Messpunkte der Oberfläche je Tag, Installation und Gerät. Idempotent (IF NOT EXISTS).
CREATE TABLE IF NOT EXISTS mess(day TEXT NOT NULL, id TEXT NOT NULL, version TEXT NOT NULL, dev TEXT NOT NULL, laden INTEGER NOT NULL DEFAULT 0,
  neu_alt REAL NOT NULL DEFAULT 0, neu_n2 REAL NOT NULL DEFAULT 0, fehler INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day, id, dev));
CREATE INDEX IF NOT EXISTS mess_version ON mess(version);

-- Build 32: Reiter „Server“ – alles vom eigenen Server in eigenen Tabellen (srv_*). Kann mehrfach laufen.
CREATE TABLE IF NOT EXISTS srv_inst(inst TEXT PRIMARY KEY, sh TEXT NOT NULL, created INTEGER NOT NULL, gesperrt INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS srv_tickets(id TEXT PRIMARY KEY, inst TEXT NOT NULL, subject TEXT NOT NULL, cat TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'offen', version TEXT NOT NULL DEFAULT '', laeuft TEXT NOT NULL DEFAULT '',
  ergebnis TEXT NOT NULL DEFAULT '', punkt TEXT NOT NULL DEFAULT '', nummer TEXT NOT NULL DEFAULT '', fixed TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS srv_tickets_inst ON srv_tickets(inst);
CREATE INDEX IF NOT EXISTS srv_tickets_updated ON srv_tickets(updated);
CREATE TABLE IF NOT EXISTS srv_msgs(tid TEXT NOT NULL, n INTEGER NOT NULL, who TEXT NOT NULL, text TEXT NOT NULL DEFAULT '', ts INTEGER NOT NULL, img TEXT NOT NULL DEFAULT '', bericht TEXT NOT NULL DEFAULT '', nonce TEXT NOT NULL DEFAULT '', PRIMARY KEY(tid, n));
CREATE INDEX IF NOT EXISTS srv_msgs_ts ON srv_msgs(ts);
CREATE TABLE IF NOT EXISTS srv_stand(nr TEXT PRIMARY KEY, version TEXT NOT NULL, kanal TEXT NOT NULL, laeuft TEXT NOT NULL DEFAULT '', erst TEXT NOT NULL, zuletzt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS srv_absturz(fp TEXT NOT NULL, nr TEXT NOT NULL, version TEXT NOT NULL, laeuft TEXT NOT NULL DEFAULT '', zeilen TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 1, erst INTEGER NOT NULL, zuletzt INTEGER NOT NULL, erledigt INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(fp, nr));

-- Build 34: Reiter „Abrechnungen“ – Support der Tablet-App „Abrechnungen im Plus“ in eigenen Tabellen (app_*). Kann mehrfach laufen.
CREATE TABLE IF NOT EXISTS app_inst(inst TEXT PRIMARY KEY, sh TEXT NOT NULL, created INTEGER NOT NULL, gesperrt INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS app_tickets(id TEXT PRIMARY KEY, inst TEXT NOT NULL, subject TEXT NOT NULL, cat TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'offen', version TEXT NOT NULL DEFAULT '', geraet TEXT NOT NULL DEFAULT '{}',
  fixed TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS app_tickets_inst ON app_tickets(inst);
CREATE INDEX IF NOT EXISTS app_tickets_updated ON app_tickets(updated);
CREATE TABLE IF NOT EXISTS app_msgs(tid TEXT NOT NULL, n INTEGER NOT NULL, who TEXT NOT NULL, text TEXT NOT NULL DEFAULT '', ts INTEGER NOT NULL, img TEXT NOT NULL DEFAULT '', nonce TEXT NOT NULL DEFAULT '', PRIMARY KEY(tid, n));
CREATE INDEX IF NOT EXISTS app_msgs_ts ON app_msgs(ts);
