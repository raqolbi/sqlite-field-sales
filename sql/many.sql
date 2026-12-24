-- 200,000 customers and a million visits, to see what is slow. Use a file of its own:
--   sqlite3 big.db ".read sql/schema.sql" ".read sql/many.sql"
BEGIN;
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 200000),
kinds(k, kind) AS (VALUES (0, 'Kedai'), (1, 'Warung'), (2, 'Kafe'), (3, 'Toko'), (4, 'Warkop'), (5, 'Rumah Kopi')),
words(k, word) AS (VALUES (0, 'Lereng'), (1, 'Makmur'), (2, 'Pojok'), (3, 'Gembira'), (4, 'Stasiun'), (5, 'Tangga'), (6, 'Senja'), (7, 'Sari'), (8, 'Cemara'), (9, 'Damai'), (10, 'Rindang')),
cities(k, city) AS (VALUES (0, 'Bandung'), (1, 'Cimahi'), (2, 'Garut'), (3, 'Sumedang'), (4, 'Tasikmalaya'), (5, 'Cianjur'), (6, 'Subang'))
INSERT INTO customers (id, name, city, phone)
SELECT i, kind || ' ' || word || ' ' || i, city, printf('0812-%04d-%04d', i / 10000, i % 10000)
FROM n JOIN kinds ON kinds.k = i % 6 JOIN words ON words.k = i % 11 JOIN cities ON cities.k = i % 7;

WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 1000000)
INSERT INTO visits (customer_id, visited_on, note)
SELECT 1 + (i * 7919) % 200000, date('2024-01-01', '+' || (i * 31 % 1080) || ' days'), NULL FROM n;
COMMIT;
