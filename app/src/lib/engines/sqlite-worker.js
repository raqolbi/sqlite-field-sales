import sqlite3InitModule from "@sqlite.org/sqlite-wasm";

let db;

async function open() {
  const sqlite3 = await sqlite3InitModule();
  // Throws when the browser cannot keep files, and then the app does not start.
  const pool = await sqlite3.installOpfsSAHPoolVfs({ name: "sales" });
  db = new pool.OpfsSAHPoolDb("/sales.db");
  db.exec("PRAGMA foreign_keys = ON");
}

function transaction(work) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const results = work();
    db.exec("COMMIT");
    return results;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

const step = ([sql, values = []]) =>
  db.exec({ sql, bind: values.length ? values : undefined, rowMode: "object", returnValue: "resultRows" });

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

onmessage = ({ data: { number, steps, sql } }) => {
  try {
    postMessage({ number, results: transaction(() => (steps ? steps.map(step) : void db.exec(sql))) });
  } catch (error) {
    postMessage({ number, error: String(error) });
  }
};
