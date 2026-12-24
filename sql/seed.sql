-- Something to practise with. All names are made up.
INSERT INTO customers (id, name, city, phone) VALUES
  (1, 'Warung Bu Tini',   'Bandung',    '0812-0000-0001'),
  (2, 'Kedai Lereng',     'Bandung',    '0812-0000-0002'),
  (3, 'Toko Makmur',      'Cimahi',     NULL),
  (4, 'Kafe Pojok',       'Bandung',    '0812-0000-0004'),
  (5, 'Rumah Teh Sari',   'Garut',      NULL),
  (6, 'Kantin Stasiun',   'Cimahi',     '0812-0000-0006'),
  (7, 'Kedai Dua Tangga', 'Garut',      '0812-0000-0007'),
  (8, 'Warkop Gembira',   'Sumedang',   NULL);

INSERT INTO products (id, name, price) VALUES
  (1, 'House blend 1 kg',    145000),
  (2, 'House blend 250 g',    42000),
  (3, 'Robusta 1 kg',         98000),
  (4, 'Arabica Garut 250 g',  68000),
  (5, 'Decaf 250 g',          75000),
  (6, 'Paper filters, 100',   35000);

INSERT INTO visits (customer_id, visited_on, note) VALUES
  (1, '2026-11-02', 'wants a smaller bag'),
  (2, '2026-11-02', NULL),
  (3, '2026-11-03', 'closed, come back on Thursday'),
  (4, '2026-11-09', 'machine is broken'),
  (6, '2026-11-10', NULL),
  (7, '2026-11-16', 'new owner, ask for Pak Dadan'),
  (1, '2026-12-01', NULL),
  (4, '2026-12-02', 'machine works again');

INSERT INTO orders (id, customer_id, ordered_on) VALUES
  (1, 1, '2026-11-02'), (2, 2, '2026-11-02'), (3, 6, '2026-11-10'),
  (4, 7, '2026-11-16'), (5, 1, '2026-12-01'), (6, 4, '2026-12-02');

INSERT INTO order_items (order_id, product_id, quantity, price) VALUES
  (1, 2,  4,  42000), (1, 6, 1, 35000),
  (2, 1,  3, 145000), (2, 4, 2, 68000),
  (3, 3, 10,  98000),
  (4, 1,  2, 140000), (4, 5, 1, 75000),
  (5, 1,  1, 145000),
  (6, 1,  5, 145000), (6, 6, 2, 35000);
