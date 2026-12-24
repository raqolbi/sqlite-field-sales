// Starts with a phone of every old version, and updates it. Run it with: node --test
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { migrate } from "../src/lib/migrate.js";

const folder = new URL("../src/lib/migrations/", import.meta.url);
const migrations = readdirSync(folder)
  .sort()
  .map((name) => readFileSync(new URL(name, folder), "utf8"));

// The same two doors as in engines/, for the SQLite of Node.
function openDb() {
  const file = new DatabaseSync(":memory:");
  file.exec("PRAGMA foreign_keys = ON");
  const transaction = (work) => {
    file.exec("BEGIN");
    try {
      const result = work();
      file.exec("COMMIT");
      return result;
    } catch (error) {
      file.exec("ROLLBACK");
      throw error;
    }
  };
  return {
    run: async (steps) => transaction(() => steps.map(([sql, values = []]) => file.prepare(sql).all(...values))),
    script: async (sql) => transaction(() => file.exec(sql)),
  };
}

const tables = "SELECT type, name, sql FROM sqlite_schema ORDER BY name";

test("a new phone", async () => {
  const db = openDb();
  await migrate(db, migrations);
  const [[{ user_version }]] = await db.run([["PRAGMA user_version"]]);
  assert.equal(user_version, migrations.length);
});

for (let old = 1; old < migrations.length; old++) {
  test(`from version ${old}, with an order that has not been sent yet`, async () => {
    const db = openDb();
    await migrate(db, migrations.slice(0, old));
    await db.script(`
      INSERT INTO customers (id, name, city) VALUES (1, 'Warung Bu Tini', 'Bandung');
      INSERT INTO products (id, name, price) VALUES (1, 'House blend 1 kg', 145000);
      INSERT INTO orders (id, customer_id, created_at) VALUES ('a', 1, '2026-12-24T08:00:00Z');
      INSERT INTO order_items VALUES ('a', 1, 2, 145000);
      INSERT INTO outbox (order_id, body) VALUES ('a', '{"id":"a"}');
    `);
    await migrate(db, migrations);

    const [orders, waiting, updated] = await db.run([["SELECT id FROM orders"], ["SELECT body FROM outbox"], [tables]]);
    assert.equal(orders.length, 1);
    assert.equal(waiting[0].body, '{"id":"a"}');

    // Updated or installed today: the result has to be exactly the same.
    const fresh = openDb();
    await migrate(fresh, migrations);
    assert.deepEqual(updated, (await fresh.run([[tables]]))[0]);
  });
}

test("a phone from before there were migrations", async () => {
  const db = openDb();
  await db.script(migrations[0]);
  assert.equal(await migrate(db, migrations), 0);
  await db.run([["SELECT deliver_on FROM orders"]]);
});

test("a migration that fails leaves everything as it was", async () => {
  const db = openDb();
  await migrate(db, migrations);
  const broken = "CREATE TABLE half (a TEXT);\nINSERT INTO nowhere VALUES (1);";
  await assert.rejects(migrate(db, [...migrations, broken]), /nowhere/);
  const [[{ user_version }], half] = await db.run([["PRAGMA user_version"], ["SELECT * FROM sqlite_schema WHERE name = 'half'"]]);
  assert.equal(user_version, migrations.length);
  assert.equal(half.length, 0);
});

test("a phone that is newer than the app", async () => {
  const db = openDb();
  await migrate(db, [...migrations, "CREATE TABLE later (a TEXT);"]);
  await assert.rejects(migrate(db, migrations), /newer version/);
});
