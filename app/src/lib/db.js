// One door to the database. The app does not know which SQLite is behind it.
import { Capacitor } from "@capacitor/core";
import { prepare } from "./prepare.js";

export const platform = Capacitor.isNativePlatform() ? "android" : "browser";

const listeners = [];
let state = ["opening"];

function setState(...now) {
  state = now;
  for (const listener of listeners) listener(...state);
}

// Calls you with "opening", "elsewhere" (another tab has the file), "open" or "failed".
export function onState(listener) {
  listeners.push(listener);
  listener(...state);
}

async function open() {
  const engine = await (platform === "android" ? import("./engines/android.js") : import("./engines/browser.js"));
  const db = await engine.open(setState);
  await prepare(db);
  return db;
}

const opened = open();
opened.then(
  () => setState("open"),
  (error) => setState("failed", String(error)),
);

// run([[sql, values], ...]) does all steps in one transaction, or none.
// The result has the rows of each step.
export async function run(steps) {
  const db = await opened;
  return db.run(steps);
}

// One question, one list of rows.
export async function query(sql, values) {
  const [rows] = await run([[sql, values]]);
  return rows;
}
