# Field sales, offline, with SQLite

**English** · [Bahasa Indonesia](README.id.md)

The code behind the series *SQLite from Scratch* on [raqolbi.my.id](https://raqolbi.my.id/notes/sqlite-from-scratch/): a small app for a sales team that keeps working without a signal, on Android and in the browser, and sends its orders later without losing or doubling one.

| File | What it is for | From part |
| --- | --- | --- |
| `sql/schema.sql` | the five tables of the sales team | 2 |
| `sql/seed.sql` | made-up customers, products, visits and orders to practise with | 2 |
| `sql/many.sql` | 200,000 customers and a million visits, to see what is slow | 11 |
| `scripts/backup.sh` | a backup of a database in use, checked before it counts | 12 |
| `app/` | the app, in the browser: Svelte, SQLite in a worker, and it opens without a signal | 13 |
| `app/src/lib/engines/android.js` | SQLite of the phone itself, through Capacitor | 14 |
| `app/src/lib/db.js` | one door for both engines | 15 |
| `app/src/lib/selfcheck.js` | six questions for whichever SQLite is behind it (`?check`) | 15 |
| `app/src/lib/orders.js` | an order, its lines and the message to the office in one transaction | 16 |
| `app/src/lib/send.js` | brings the queue to the office | 17 |
| `server/` | the office: Go and PostgreSQL, never saves an order twice | 17 |
| `app/src/lib/fetch.js` | gets what the office changed since the last time | 18 |
| `app/src/lib/migrations/` | every change to the tables on the phone, in order | 19 |
| `app/test/` | updates a phone of every old version | 19 |

Each part of the series that changes a file has a tag, `part-NN`.

## Running it

```sh
# the office, on http://localhost:8080
cd server && docker compose up -d && go run .

# the app, on http://localhost:5173
cd app && npm install && npm run dev

# the app on Android (Android Studio with SDK 37)
npx cap add android && npm run build && npx cap sync && npx cap run android
adb reverse tcp:8080 tcp:8080
```

This is for practising. There is no login, and `server` in `app/capacitor.config.json` allows plain `http`. Take that out before you give the app to anyone.

## License

[MIT](LICENSE)
