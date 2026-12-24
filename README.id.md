# Sales lapangan, tanpa sinyal, dengan SQLite

[English](README.md) · **Bahasa Indonesia**

Kode di balik seri *SQLite dari Nol* di [raqolbi.my.id](https://raqolbi.my.id/id/notes/sqlite-from-scratch/): aplikasi kecil untuk tim sales yang tetap jalan tanpa sinyal, di Android dan di browser, lalu mengirim pesanannya belakangan tanpa ada yang hilang atau ganda.

| Berkas | Gunanya | Mulai bagian |
| --- | --- | --- |
| `sql/schema.sql` | kelima tabel milik tim sales | 2 |
| `sql/seed.sql` | pelanggan, produk, kunjungan, dan pesanan karangan untuk latihan | 2 |
| `sql/many.sql` | 200.000 pelanggan dan sejuta kunjungan, untuk melihat apa yang lambat | 11 |
| `scripts/backup.sh` | backup dari database yang sedang dipakai, diperiksa sebelum dianggap jadi | 12 |
| `app/` | aplikasinya, di browser: Svelte, SQLite di worker, dan terbuka tanpa sinyal | 13 |
| `app/src/lib/engines/android.js` | SQLite di HP itu sendiri, lewat Capacitor | 14 |
| `app/src/lib/db.js` | satu pintu untuk kedua mesin | 15 |
| `app/src/lib/selfcheck.js` | enam pertanyaan untuk SQLite mana pun di belakangnya (`?check`) | 15 |
| `app/src/lib/orders.js` | pesanan, isinya, dan pesan ke kantor dalam satu transaksi | 16 |
| `app/src/lib/send.js` | membawa antreannya ke kantor | 17 |
| `server/` | kantornya: Go dan PostgreSQL, tidak pernah menyimpan pesanan dua kali | 17 |
| `app/src/lib/fetch.js` | mengambil yang diubah kantor sejak terakhir kali | 18 |
| `app/src/lib/migrations/` | setiap perubahan tabel di HP, berurutan | 19 |
| `app/test/` | memperbarui HP dari setiap versi lama | 19 |

Setiap bagian seri yang mengubah berkas punya tag, `part-NN`.

## Menjalankannya

```sh
# kantornya, di http://localhost:8080
cd server && docker compose up -d && go run .

# aplikasinya, di http://localhost:5173
cd app && npm install && npm run dev

# aplikasinya di Android (Android Studio dengan SDK 37)
npx cap add android && npm run build && npx cap sync && npx cap run android
adb reverse tcp:8080 tcp:8080
```

Ini untuk latihan. Belum ada login, dan `server` di `app/capacitor.config.json` mengizinkan `http` biasa. Buang itu sebelum Anda memberikan aplikasinya kepada siapa pun.

## Lisensi

[MIT](LICENSE)
