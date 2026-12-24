-- The database of a small coffee roaster with a sales team.
CREATE TABLE customers (
  id    INTEGER PRIMARY KEY,
  name  TEXT NOT NULL,
  city  TEXT NOT NULL,
  phone TEXT
) STRICT;

CREATE TABLE products (
  id    INTEGER PRIMARY KEY,
  name  TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0)
) STRICT;

CREATE TABLE visits (
  id          INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers (id),
  visited_on  TEXT NOT NULL CHECK (visited_on IS date(visited_on)),
  note        TEXT
) STRICT;

CREATE TABLE orders (
  id          INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers (id),
  ordered_on  TEXT NOT NULL CHECK (ordered_on IS date(ordered_on))
) STRICT;

CREATE TABLE order_items (
  order_id   INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products (id),
  quantity   INTEGER NOT NULL CHECK (quantity > 0),
  price      INTEGER NOT NULL CHECK (price >= 0),
  PRIMARY KEY (order_id, product_id)
) STRICT;

CREATE INDEX visits_customer ON visits (customer_id, visited_on);
CREATE INDEX orders_customer ON orders (customer_id, ordered_on);
