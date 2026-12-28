CREATE TABLE duels(code TEXT PRIMARY KEY, rev INTEGER NOT NULL, expires INTEGER NOT NULL, body TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX duel_expiry ON duels(expires);
