-- The same made-up customers and products as on the phones.
INSERT INTO customers (id, name, city, phone)
SELECT * FROM (VALUES
  (1, 'Warung Bu Tini', 'Bandung', '0812-0000-0001'),
  (2, 'Kedai Lereng', 'Bandung', '0812-0000-0002'),
  (3, 'Toko Makmur', 'Cimahi', NULL),
  (4, 'Kafe Pojok', 'Bandung', '0812-0000-0004'),
  (5, 'Rumah Teh Sari', 'Garut', NULL),
  (6, 'Kantin Stasiun', 'Cimahi', '0812-0000-0006'),
  (7, 'Kedai Dua Tangga', 'Garut', '0812-0000-0007'),
  (8, 'Warkop Gembira', 'Sumedang', NULL)
) AS sample WHERE NOT EXISTS (SELECT 1 FROM customers);

INSERT INTO products (id, name, price)
SELECT * FROM (VALUES
  (1, 'House blend 1 kg', 145000),
  (2, 'House blend 250 g', 42000),
  (3, 'Robusta 1 kg', 98000),
  (4, 'Arabica Garut 250 g', 68000),
  (5, 'Decaf 250 g', 75000),
  (6, 'Paper filters, 100', 35000)
) AS sample WHERE NOT EXISTS (SELECT 1 FROM products);
