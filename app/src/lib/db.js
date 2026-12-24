// The rest of the app only knows this file. SQLite itself runs in a worker.
const worker = new Worker(new URL("./sqlite-worker.js", import.meta.url), { type: "module" });
const waiting = new Map();
let last = 0;

// Asks the browser not to clean up our file when the disk gets full. It may say no.
navigator.storage.persist();

// Calls you with "open", "elsewhere" (another tab has the file) or "failed".
export function onState(listener) {
  worker.addEventListener("message", ({ data }) => {
    if (data.state) listener(data.state, data.message);
  });
}

worker.addEventListener("message", ({ data }) => {
  const answer = waiting.get(data.number);
  if (!answer) return;
  waiting.delete(data.number);
  if (data.error) answer.reject(new Error(data.error));
  else answer.resolve(data.results);
});

// run([[sql, values], ...]) does all steps in one transaction, or none.
export function run(steps) {
  return new Promise((resolve, reject) => {
    waiting.set(++last, { resolve, reject });
    worker.postMessage({ number: last, steps });
  });
}

// One question, one list of rows.
export async function query(sql, values) {
  const [rows] = await run([[sql, values]]);
  return rows;
}
