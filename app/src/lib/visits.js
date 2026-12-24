import { query, run } from "./db.js";

export function customers(search = "") {
  return query(
    `SELECT c.id, c.name, c.city, max(v.visited_on) AS last_visit, count(v.id) AS visits
     FROM customers AS c LEFT JOIN visits AS v ON v.customer_id = c.id
     WHERE c.closed_on IS NULL AND c.name LIKE '%' || ? || '%'
     GROUP BY c.id
     ORDER BY c.name COLLATE NOCASE`,
    [search],
  );
}

// One step for run(), so that it can also go in the transaction of an order.
export function visitStep(customerId, note) {
  const today = new Date().toLocaleDateString("sv"); // Swedish writes a date as 2026-12-24
  return ["INSERT INTO visits (customer_id, visited_on, note) VALUES (?, ?, ?)", [customerId, today, note || null]];
}

export const saveVisit = (customerId, note) => run([visitStep(customerId, note)]);
