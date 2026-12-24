CREATE TABLE IF NOT EXISTS customers (
  id   integer PRIMARY KEY,
  name text NOT NULL,
  city text NOT NULL,
  phone text
);

CREATE TABLE IF NOT EXISTS products (
  id    integer PRIMARY KEY,
  name  text NOT NULL,
  price bigint NOT NULL CHECK (price >= 0)
);

CREATE TABLE IF NOT EXISTS orders (
  id          uuid PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers (id),
  created_at  timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  order_id   uuid NOT NULL REFERENCES orders (id),
  product_id integer NOT NULL REFERENCES products (id),
  quantity   integer NOT NULL CHECK (quantity > 0),
  price      bigint NOT NULL CHECK (price >= 0),
  PRIMARY KEY (order_id, product_id)
);
