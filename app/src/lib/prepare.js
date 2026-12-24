// What has to happen to the database before the app can use it.
import { migrate } from "./migrate.js";

const files = import.meta.glob("./migrations/*.sql", { query: "?raw", import: "default", eager: true });
const migrations = Object.keys(files)
  .sort()
  .map((name) => files[name]);

export const prepare = (db) => migrate(db, migrations);
