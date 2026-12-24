// The same questions for every SQLite behind db.js. Open the app with ?check to see the answers.
import { platform, query, run } from "./db.js";

const refused = async (steps) => {
  try {
    await run(steps);
    return false;
  } catch {
    return true;
  }
};

const checks = {
  "foreign keys are on": async () => (await query("PRAGMA foreign_keys"))[0].foreign_keys === 1,
  "a visit to nobody is refused": () => refused([["INSERT INTO visits (customer_id, visited_on) VALUES (999, '2026-12-24')"]]),
  "a word is not a price": () => refused([["INSERT INTO products (id, name, price) VALUES (900, 'x', 'twenty')"]]),
  "half a transaction leaves nothing": async () => {
    await refused([
      ["INSERT INTO products (id, name, price) VALUES (901, 'half', 1)"],
      ["INSERT INTO products (id, name, price) VALUES (902, 'broken', -1)"],
    ]);
    return (await query("SELECT count(*) AS n FROM products WHERE id = 901"))[0].n === 0;
  },
  "twenty at the same time all get in": async () => {
    await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        run([
          ["INSERT INTO products (id, name, price) VALUES (?, 'many', 1)", [1000 + i]],
          ["UPDATE products SET price = 2 WHERE id = ?", [1000 + i]],
        ]),
      ),
    );
    const [{ n }] = await query("SELECT count(*) AS n FROM products WHERE name = 'many' AND price = 2");
    await run([["DELETE FROM products WHERE name = 'many'"]]);
    return n === 20;
  },
  "text, numbers and nothing come back as they went in": async () => {
    const values = ["it's \"quoted\", é ☕", 9007199254740991, 0.5, null];
    const [row] = await query("SELECT ? AS a, ? AS b, ? AS c, ? AS d", values);
    return JSON.stringify(Object.values(row)) === JSON.stringify(values);
  },
};

export async function selfcheck() {
  const [{ version }] = await query("SELECT sqlite_version() AS version");
  const lines = [`${platform}, SQLite ${version}`];
  for (const [name, check] of Object.entries(checks)) {
    const good = await check().catch((error) => String(error));
    lines.push(`${good === true ? "ok   " : "WRONG"} ${name}${typeof good === "string" ? `: ${good}` : ""}`);
  }
  return lines;
}
