package main

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"strconv"

	"github.com/jackc/pgx/v5"
)

type customer struct {
	ID       int     `json:"id"`
	Name     string  `json:"name"`
	City     string  `json:"city"`
	Phone    *string `json:"phone"`
	ClosedOn *string `json:"closed_on"`
}

type product struct {
	ID       int     `json:"id"`
	Name     string  `json:"name"`
	Price    int64   `json:"price"`
	ClosedOn *string `json:"closed_on"`
}

type changes struct {
	Version   int64      `json:"version"`
	Customers []customer `json:"customers"`
	Products  []product  `json:"products"`
}

// Everything that changed after version ?since. Zero gives everything.
func (s *server) sendChanges(w http.ResponseWriter, r *http.Request) {
	since, err := strconv.ParseInt(r.URL.Query().Get("since"), 10, 64)
	if err != nil {
		http.Error(w, "since is a number", http.StatusBadRequest)
		return
	}
	c, err := s.changesSince(r.Context(), since)
	if err != nil {
		log.Println("changes:", err)
		http.Error(w, "something went wrong here", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(c)
}

func (s *server) changesSince(ctx context.Context, since int64) (c changes, err error) {
	// The three questions have to see the same moment.
	sameMoment := pgx.TxOptions{IsoLevel: pgx.RepeatableRead, AccessMode: pgx.ReadOnly}
	err = pgx.BeginTxFunc(ctx, s.db, sameMoment, func(tx pgx.Tx) error {
		if err := tx.QueryRow(ctx, "SELECT version FROM last_change").Scan(&c.Version); err != nil {
			return err
		}
		rows, _ := tx.Query(ctx, "SELECT id, name, city, phone, closed_on::text FROM customers WHERE version > $1 ORDER BY version", since)
		if c.Customers, err = pgx.CollectRows(rows, pgx.RowToStructByPos[customer]); err != nil {
			return err
		}
		rows, _ = tx.Query(ctx, "SELECT id, name, price, closed_on::text FROM products WHERE version > $1 ORDER BY version", since)
		c.Products, err = pgx.CollectRows(rows, pgx.RowToStructByPos[product])
		return err
	})
	return c, err
}
