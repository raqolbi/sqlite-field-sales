import { query, run } from "./db.js";
import { visitStep } from "./visits.js";

export const products = () => query("SELECT id, name, price FROM products WHERE closed_on IS NULL ORDER BY name COLLATE NOCASE");

// items: [{ product_id, quantity, price }]
// The order, the message to the office and the visit are saved together, or not at all.
export async function saveOrder(customerId, items, note, deliverOn) {
  const order = {
    id: crypto.randomUUID(),
    customer_id: customerId,
    created_at: new Date().toISOString(),
    deliver_on: deliverOn,
    items,
  };
  await run([
    [
      "INSERT INTO orders (id, customer_id, created_at, deliver_on) VALUES (?, ?, ?, ?)",
      [order.id, order.customer_id, order.created_at, order.deliver_on],
    ],
    ...items.map((item) => [
      "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)",
      [order.id, item.product_id, item.quantity, item.price],
    ]),
    ["INSERT INTO outbox (order_id, body) VALUES (?, ?)", [order.id, JSON.stringify(order)]],
    visitStep(customerId, note),
  ]);
  return order.id;
}

export function recentOrders() {
  return query(
    `SELECT o.id, c.name AS customer, o.created_at, sum(i.quantity * i.price) AS total,
            CASE WHEN x.order_id IS NULL THEN 'sent' WHEN x.refused IS NULL THEN 'waiting' ELSE 'refused' END AS state,
            x.refused
     FROM orders AS o
     JOIN customers AS c ON c.id = o.customer_id
     JOIN order_items AS i ON i.order_id = o.id
     LEFT JOIN outbox AS x ON x.order_id = o.id
     GROUP BY o.id
     ORDER BY o.created_at DESC
     LIMIT 20`,
  );
}

export async function waitingCount() {
  const [{ n }] = await query("SELECT count(*) AS n FROM outbox WHERE refused IS NULL");
  return n;
}
