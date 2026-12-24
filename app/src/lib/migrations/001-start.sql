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

-- The id is made on the phone, so that two phones never choose the same one.
CREATE TABLE IF NOT EXISTS orders (
  id          TEXT PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers (id),
  created_at  TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS order_items (
  order_id   TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products (id),
  quantity   INTEGER NOT NULL CHECK (quantity > 0),
  price      INTEGER NOT NULL CHECK (price >= 0),
  PRIMARY KEY (order_id, product_id)
) STRICT;

-- What still has to go to the office, in the order in which it was made.
CREATE TABLE IF NOT EXISTS outbox (
  number   INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL UNIQUE REFERENCES orders (id),
  body     TEXT NOT NULL CHECK (json_valid(body)),
  refused  TEXT
) STRICT;

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
) STRICT;
