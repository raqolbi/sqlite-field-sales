import sqlite3InitModule from "@sqlite.org/sqlite-wasm";
import schema from "./schema.sql?raw";
import sample from "./sample.sql?raw";

let db;

async function open() {
  const sqlite3 = await sqlite3InitModule();
  // Throws when the browser cannot keep files. That is what we want: see db.js.
  const pool = await sqlite3.installOpfsSAHPoolVfs({ name: "sales" });
  db = new pool.OpfsSAHPoolDb("/sales.db");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(schema);
  db.exec(sample);
}

// All steps in one transaction. The result has the rows of each step.
function run(steps) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const results = steps.map(([sql, values = []]) =>
      db.exec({ sql, bind: values.length ? values : undefined, rowMode: "object", returnValue: "resultRows" }),
    );
    db.exec("COMMIT");
    return results;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

// Only one tab at a time can have the file open. The lock is free again when that tab closes.
navigator.locks.request("sales.db", { ifAvailable: true }, (lock) => {
  if (!lock) postMessage({ state: "elsewhere" });
});
navigator.locks.request("sales.db", async () => {
  try {
    await open();
    postMessage({ state: "open" });
  } catch (error) {
    postMessage({ state: "failed", message: String(error) });
  }
  return new Promise(() => {});
});

onmessage = ({ data: { number, steps } }) => {
  try {
    postMessage({ number, results: run(steps) });
  } catch (error) {
    postMessage({ number, error: String(error) });
  }
};
