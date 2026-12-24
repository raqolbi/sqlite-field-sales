// The office side of the sales app: it receives orders, and never saves one twice.
package main

import (
	"context"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"strconv"
	"sync/atomic"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed schema.sql
var schema string

//go:embed sample.sql
var sample string

type item struct {
	ProductID int   `json:"product_id"`
	Quantity  int   `json:"quantity"`
	Price     int64 `json:"price"`
}

type order struct {
	ID         string    `json:"id"`
	CustomerID int       `json:"customer_id"`
	CreatedAt  time.Time `json:"created_at"`
	DeliverOn  *string   `json:"deliver_on"` // older apps do not send this
	Items      []item    `json:"items"`
}

type server struct {
	db      *pgxpool.Pool
	badLine int64 // cut off every n-th answer, to practise
	answers atomic.Int64
}

func env(name, standard string) string {
	if value := os.Getenv(name); value != "" {
		return value
	}
	return standard
}

func main() {
	ctx := context.Background()
	db, err := pgxpool.New(ctx, env("DATABASE_URL", "postgres://sales:only-for-practice@localhost:5432/sales"))
	if err != nil {
		log.Fatal(err)
	}
	if _, err := db.Exec(ctx, schema+sample); err != nil {
		log.Fatal(err)
	}
	s := &server{db: db}
	s.badLine, _ = strconv.ParseInt(os.Getenv("BAD_LINE"), 10, 64)

	mux := http.NewServeMux()
	mux.HandleFunc("POST /orders", s.receiveOrder)
	mux.HandleFunc("GET /changes", s.sendChanges)

	addr := env("ADDR", "localhost:8080")
	log.Println("listening on", addr)
	log.Fatal((&http.Server{Addr: addr, Handler: allowApp(mux), ReadTimeout: 10 * time.Second}).ListenAndServe())
}

// The app comes from another address than the server, so the browser asks first.
func allowApp(next http.Handler) http.Handler {
	allowed := map[string]bool{"http://localhost:5173": true, "http://localhost:4173": true, "http://localhost": true, "https://localhost": true}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Vary", "Origin")
		if origin := r.Header.Get("Origin"); allowed[origin] {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

// 201: new. 200: we had it already, which is fine too. 422: this will never be right,
// so do not send it again. Anything else: try again later.
func (s *server) receiveOrder(w http.ResponseWriter, r *http.Request) {
	var o order
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10)).Decode(&o); err != nil {
		http.Error(w, "this is not an order", http.StatusUnprocessableEntity)
		return
	}
	if len(o.Items) == 0 {
		http.Error(w, "an order without products", http.StatusUnprocessableEntity)
		return
	}

	isNew, err := s.save(r.Context(), o)
	var pgErr *pgconn.PgError
	switch {
	case errors.As(err, &pgErr) && (pgErr.Code[:2] == "23" || pgErr.Code[:2] == "22"): // a rule of the database, or a value that is no value
		http.Error(w, reason(pgErr), http.StatusUnprocessableEntity)
		return
	case err != nil:
		log.Println("save:", err)
		http.Error(w, "something went wrong here", http.StatusInternalServerError)
		return
	}

	log.Printf("order %.8s from customer %d, new: %t", o.ID, o.CustomerID, isNew)
	if s.badLine > 0 && s.answers.Add(1)%s.badLine == 0 {
		panic(http.ErrAbortHandler) // saved, but the phone never hears it
	}
	if isNew {
		w.WriteHeader(http.StatusCreated)
	}
}

// The salesman made this agreement with the list that he had. The order stays as it is,
// and somebody in the office gets to see that something does not fit.
const lookAt = `
UPDATE orders AS o SET review = r.why
FROM (
  SELECT i.order_id, string_agg(
    CASE WHEN p.closed_on IS NOT NULL THEN p.name || ' is no longer sold'
         ELSE p.name || ' costs ' || p.price || ' now, agreed: ' || i.price END, '; ' ORDER BY p.id) AS why
  FROM order_items AS i JOIN products AS p ON p.id = i.product_id
  WHERE p.closed_on IS NOT NULL OR p.price <> i.price
  GROUP BY i.order_id
) AS r
WHERE r.order_id = o.id AND o.id = $1`

func (s *server) save(ctx context.Context, o order) (isNew bool, err error) {
	err = pgx.BeginFunc(ctx, s.db, func(tx pgx.Tx) error {
		tag, err := tx.Exec(ctx,
			`INSERT INTO orders (id, customer_id, created_at, deliver_on) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING`,
			o.ID, o.CustomerID, o.CreatedAt, o.DeliverOn)
		if err != nil || tag.RowsAffected() == 0 {
			return err
		}
		isNew = true
		for _, i := range o.Items {
			if _, err := tx.Exec(ctx,
				`INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)`,
				o.ID, i.ProductID, i.Quantity, i.Price); err != nil {
				return err
			}
		}
		_, err = tx.Exec(ctx, lookAt, o.ID)
		return err
	})
	return isNew, err
}

func reason(err *pgconn.PgError) string {
	switch err.ConstraintName {
	case "orders_customer_id_fkey":
		return "this customer does not exist"
	case "order_items_product_id_fkey":
		return "this product does not exist"
	}
	return fmt.Sprintf("the office does not accept this (%s)", err.ConstraintName)
}
