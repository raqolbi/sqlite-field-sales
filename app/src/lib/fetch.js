// Gets what the office changed since the last time.
import { query, run } from "./db.js";
import { server } from "./server.js";

const saveCustomer = `
  INSERT INTO customers (id, name, city, phone, closed_on) VALUES (?, ?, ?, ?, ?)
  ON CONFLICT (id) DO UPDATE SET name = excluded.name, city = excluded.city, phone = excluded.phone, closed_on = excluded.closed_on`;

const saveProduct = `
  INSERT INTO products (id, name, price, closed_on) VALUES (?, ?, ?, ?)
  ON CONFLICT (id) DO UPDATE SET name = excluded.name, price = excluded.price, closed_on = excluded.closed_on`;

const saveVersion = `
  INSERT INTO settings (key, value) VALUES ('version', ?)
  ON CONFLICT (key) DO UPDATE SET value = excluded.value`;

// Says whether something changed.
export async function fetchChanges() {
  const [known] = await query("SELECT value FROM settings WHERE key = 'version'");
  const since = known?.value ?? "0";
  const answer = await fetch(`${server}/changes?since=${since}`, { signal: AbortSignal.timeout(15000) });
  if (!answer.ok) throw new Error(`the office answers ${answer.status}`);
  const { version, customers, products } = await answer.json();
  if (String(version) === since) return false;

  // The new version is saved together with the changes themselves. If something goes wrong
  // halfway, neither is there, and the next attempt simply gets the same again.
  await run([
    ...customers.map((c) => [saveCustomer, [c.id, c.name, c.city, c.phone, c.closed_on]]),
    ...products.map((p) => [saveProduct, [p.id, p.name, p.price, p.closed_on]]),
    [saveVersion, [String(version)]],
  ]);
  return true;
}
