// Brings the outbox to the office, one order at a time and in the right order.
import { query, run } from "./db.js";

const server = import.meta.env.VITE_SERVER ?? "http://localhost:8080";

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

export async function sendAll() {
  if (busy) return;
  busy = true;
  clearTimeout(timer);
  try {
    for (;;) {
      const [next] = await query("SELECT order_id, body FROM outbox WHERE refused IS NULL ORDER BY number LIMIT 1");
      if (!next) break;
      await sendOne(next);
      wait = 0;
      changed();
    }
  } catch {
    // No signal, or no answer. The order is still in the outbox, so nothing is lost.
    wait = Math.min(wait * 2 || 2, 300);
    timer = setTimeout(sendAll, wait * 1000);
  } finally {
    busy = false;
  }
}

// Call this once. After that it sends by itself, as soon as there is something and there is a signal.
export function startSending(onChange) {
  changed = onChange;
  addEventListener("online", sendAll);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && sendAll());
  sendAll();
}
