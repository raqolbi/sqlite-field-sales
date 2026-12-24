// SQLite of the phone itself, through a Capacitor plugin.
import { CapacitorSQLite, SQLiteConnection } from "@capacitor-community/sqlite";

export async function open() {
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  // After a reload of the page, the phone may still have the old connection.
  await sqlite.checkConnectionsConsistency();
  const db = (await sqlite.isConnection("sales", false)).result
    ? await sqlite.retrieveConnection("sales", false)
    : await sqlite.createConnection("sales", false, "no-encryption", 1, false);
  await db.open();
  await db.execute("PRAGMA foreign_keys = ON", false);

  async function transaction(work) {
    await db.beginTransaction();
    try {
      const results = await work();
      await db.commitTransaction();
      return results;
    } catch (error) {
      await db.rollbackTransaction();
      throw error;
    }
  }

  async function all(steps) {
    const results = [];
    for (const [sql, values = []] of steps) {
      if (/^\s*(select|with|pragma)/i.test(sql)) results.push((await db.query(sql, values)).values);
      else {
        await db.run(sql, values, false);
        results.push([]);
      }
    }
    return results;
  }

  // Every step waits for an answer from the phone. Without a queue, a second
  // transaction would begin in the middle of the first.
  let previous = Promise.resolve();
  function next(work) {
    const mine = previous.then(() => transaction(work));
    previous = mine.catch(() => {});
    return mine;
  }

  return {
    run: (steps) => next(() => all(steps)),
    script: (sql) => next(() => db.execute(sql, false)),
  };
}
