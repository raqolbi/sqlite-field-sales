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

-- Something is wrong with this order, but the customer did agree to it.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS review text;

ALTER TABLE customers ADD COLUMN IF NOT EXISTS closed_on date;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS closed_on date;
ALTER TABLE products ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;

-- One row, that counts every change.
CREATE TABLE IF NOT EXISTS last_change (version bigint NOT NULL);
INSERT INTO last_change SELECT 0 WHERE NOT EXISTS (SELECT 1 FROM last_change);

-- Whoever changes something keeps the row locked until COMMIT. So the numbers become
-- visible in the right order, and a phone cannot skip one.
CREATE OR REPLACE FUNCTION number_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE last_change SET version = version + 1 RETURNING version INTO NEW.version;
  RETURN NEW;
END $$;

CREATE OR REPLACE TRIGGER number_change BEFORE INSERT OR UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION number_change();
CREATE OR REPLACE TRIGGER number_change BEFORE INSERT OR UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION number_change();

-- What was already there gets a number too.
UPDATE customers SET version = 0 WHERE version = 0;
UPDATE products SET version = 0 WHERE version = 0;

CREATE INDEX IF NOT EXISTS customers_version ON customers (version);
CREATE INDEX IF NOT EXISTS products_version ON products (version);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS deliver_on date;
