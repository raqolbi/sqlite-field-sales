// Brings the outbox to the office, one order at a time and in the right order.
// After that it gets what changed over there.
import { query, run } from "./db.js";
import { fetchChanges } from "./fetch.js";
import { server } from "./server.js";

let busy = false;
let wait = 0; // seconds until the next attempt
let timer;
let changed = () => {};

async function sendOne({ order_id, body }) {
  const answer = await fetch(`${server}/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    signal: AbortSignal.timeout(15000),
  });
  if (answer.ok) {
    await run([["DELETE FROM outbox WHERE order_id = ?", [order_id]]]);
  } else if (answer.status === 422) {
    // Sending it again will not make it right. Somebody has to look at it.
    await run([["UPDATE outbox SET refused = ? WHERE order_id = ?", [(await answer.text()).trim(), order_id]]]);
  } else {
    throw new Error(`the office answers ${answer.status}`);
  }
}

export async function sync() {
  if (busy) return;
  busy = true;
  clearTimeout(timer);
  try {
    for (;;) {
      const [next] = await query("SELECT order_id, body FROM outbox WHERE refused IS NULL ORDER BY number LIMIT 1");
      if (!next) break;
      await sendOne(next);
      changed();
    }
    if (await fetchChanges()) changed();
    wait = 0;
    timer = setTimeout(sync, 5 * 60 * 1000);
  } catch {
    // No signal, or no answer. The order is still in the outbox, so nothing is lost.
    wait = Math.min(wait * 2 || 2, 300);
    timer = setTimeout(sync, wait * 1000);
  } finally {
    busy = false;
  }
}

// Call this once. After that it goes by itself, as soon as there is a signal.
export function startSync(onChange) {
  changed = onChange;
  addEventListener("online", sync);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && sync());
  sync();
}
