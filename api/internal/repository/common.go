package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"

	"github.com/risanussy/lms-school/api/internal/domain"

	"github.com/jmoiron/sqlx"
	"github.com/lib/pq"
)

// mapError menerjemahkan error database menjadi sentinel error domain
func mapError(err error, entity string) error {
	if err == nil {
		return nil
	}

	if errors.Is(err, sql.ErrNoRows) {
		return fmt.Errorf("%s: %w", entity, domain.ErrNotFound)
	}

	var pqErr *pq.Error
	if errors.As(err, &pqErr) {
		switch pqErr.Code {
		case "23505": // unique_violation
			return fmt.Errorf("%s: %w", entity, domain.ErrConflict)
		case "23503", "23514", "22P02": // foreign_key, check, invalid_text_representation
			return fmt.Errorf("%s: referensi atau nilai tidak valid: %w", entity, domain.ErrInvalidInput)
		}
	}

	return fmt.Errorf("%s: %w", entity, err)
}

// checkAffected memastikan minimal 1 baris terpengaruh, jika tidak -> ErrNotFound
func checkAffected(result sql.Result, entity string) error {
	rows, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("%s: %w", entity, err)
	}
	if rows == 0 {
		return fmt.Errorf("%s: %w", entity, domain.ErrNotFound)
	}
	return nil
}

// filterBuilder membantu menyusun klausa WHERE dengan placeholder $n
type filterBuilder struct {
	conds []string
	args  []interface{}
}

// add menambah kondisi; cond memakai %[1]d sebagai nomor placeholder,
// contoh: "school_id = $%[1]d"
func (f *filterBuilder) add(cond string, value interface{}) {
	f.args = append(f.args, value)
	f.conds = append(f.conds, fmt.Sprintf(cond, len(f.args)))
}

func (f *filterBuilder) where() string {
	if len(f.conds) == 0 {
		return ""
	}
	return "WHERE " + strings.Join(f.conds, " AND ")
}

// listPaged menjalankan COUNT(*) dan SELECT * dengan pagination.
// dest harus pointer ke slice; table dan orderBy harus konstanta (bukan input user).
func listPaged(ctx context.Context, db *sqlx.DB, dest interface{}, table string, f *filterBuilder, orderBy string, limit, offset int) (int64, error) {
	var total int64

	countQuery := fmt.Sprintf("SELECT COUNT(*) FROM %s %s", table, f.where())
	if err := db.GetContext(ctx, &total, countQuery, f.args...); err != nil {
		return 0, fmt.Errorf("failed to count %s: %w", table, err)
	}

	n := len(f.args)
	query := fmt.Sprintf("SELECT * FROM %s %s ORDER BY %s LIMIT $%d OFFSET $%d",
		table, f.where(), orderBy, n+1, n+2)

	args := append(append([]interface{}{}, f.args...), limit, offset)
	if err := db.SelectContext(ctx, dest, query, args...); err != nil {
		return 0, fmt.Errorf("failed to list %s: %w", table, err)
	}

	return total, nil
}
