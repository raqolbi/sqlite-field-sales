CREATE TABLE IF NOT EXISTS customers (
  id        INTEGER PRIMARY KEY,
  name      TEXT NOT NULL,
  city      TEXT NOT NULL,
  phone     TEXT,
  closed_on TEXT CHECK (closed_on IS date(closed_on))
) STRICT;

CREATE TABLE IF NOT EXISTS products (
  id        INTEGER PRIMARY KEY,
  name      TEXT NOT NULL,
  price     INTEGER NOT NULL CHECK (price >= 0),
  closed_on TEXT CHECK (closed_on IS date(closed_on))
) STRICT;

CREATE TABLE IF NOT EXISTS visits (
  id          INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers (id),
  visited_on  TEXT NOT NULL CHECK (visited_on IS date(visited_on)),
  note        TEXT
) STRICT;

CREATE INDEX IF NOT EXISTS visits_customer ON visits (customer_id, visited_on);
