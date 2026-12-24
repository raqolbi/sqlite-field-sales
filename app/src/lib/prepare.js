// What has to be in the database before the app can use it.
import sample from "./sample.sql?raw";
import schema from "./schema.sql?raw";

export async function prepare(db) {
  await db.script(schema);
  await db.script(sample);
}
