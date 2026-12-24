// SQLite in the browser. It runs in a worker, see sqlite-worker.js.
export function open(onState) {
  // Asks the browser not to clean up our file when the disk gets full. It may say no.
  navigator.storage.persist();
  const worker = new Worker(new URL("./sqlite-worker.js", import.meta.url), { type: "module" });
  const waiting = new Map();
  let last = 0;

  const ask = (question) =>
    new Promise((resolve, reject) => {
      waiting.set(++last, { resolve, reject });
      worker.postMessage({ number: last, ...question });
    });

  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.state === "open") return resolve({ run: (steps) => ask({ steps }), script: (sql) => ask({ sql }) });
      if (data.state === "failed") return reject(new Error(data.message));
      if (data.state) return onState(data.state);
      const answer = waiting.get(data.number);
      waiting.delete(data.number);
      if (data.error) answer.reject(new Error(data.error));
      else answer.resolve(data.results);
    };
  });
}
