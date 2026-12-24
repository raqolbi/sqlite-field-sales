// SQLite of the phone itself, through a Capacitor plugin.
import { CapacitorSQLite, SQLiteConnection } from "@capacitor-community/sqlite";
import schema from "../schema.sql?raw";
import sample from "../sample.sql?raw";

export async function open() {
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  // After a reload of the page, the phone may still have the old connection.
  await sqlite.checkConnectionsConsistency();
  const db = (await sqlite.isConnection("sales", false)).result
    ? await sqlite.retrieveConnection("sales", false)
    : await sqlite.createConnection("sales", false, "no-encryption", 1, false);
  await db.open();
  await db.execute("PRAGMA foreign_keys = ON", false);
  await db.execute(schema);
  await db.execute(sample);

  async function transaction(steps) {
    const results = [];
    await db.beginTransaction();
    try {
      for (const [sql, values = []] of steps) {
        if (/^\s*(select|with|pragma)/i.test(sql)) results.push((await db.query(sql, values)).values);
        else {
          await db.run(sql, values, false);
          results.push([]);
        }
      }
      await db.commitTransaction();
      return results;
    } catch (error) {
      await db.rollbackTransaction();
      throw error;
    }
  }

  // Every step waits for an answer from the phone. Without a queue, a second
  // transaction would begin in the middle of the first.
  let previous = Promise.resolve();
  return {
    run(steps) {
      const mine = previous.then(() => transaction(steps));
      previous = mine.catch(() => {});
      return mine;
    },
  };
}
