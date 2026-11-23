package domain

import (
	"errors"
	"fmt"
	"time"
)

// Sentinel error yang dipakai lintas layer (repository -> service -> handler)
var (
	ErrNotFound           = errors.New("data tidak ditemukan")
	ErrInvalidInput       = errors.New("input tidak valid")
	ErrConflict           = errors.New("data sudah ada")
	ErrInvalidCredentials = errors.New("email atau password salah")
	ErrUnauthorized       = errors.New("tidak diizinkan")
)

// DateLayout adalah format tanggal (YYYY-MM-DD) yang dipakai di request
const DateLayout = "2006-01-02"

// ParseDate mem-parse string tanggal YYYY-MM-DD
func ParseDate(value string) (time.Time, error) {
	t, err := time.Parse(DateLayout, value)
	if err != nil {
		return time.Time{}, fmt.Errorf("format tanggal harus YYYY-MM-DD: %w", ErrInvalidInput)
	}
	return t, nil
}

// PaginationRequest adalah parameter pagination bersama untuk semua list endpoint
type PaginationRequest struct {
	Page  int `form:"page,default=1" binding:"min=1" example:"1"`
	Limit int `form:"limit,default=10" binding:"min=1,max=100" example:"10"`
}

// Normalize memastikan nilai page & limit selalu valid
func (p *PaginationRequest) Normalize() {
	if p.Page < 1 {
		p.Page = 1
	}
	if p.Limit < 1 {
		p.Limit = 10
	}
	if p.Limit > 100 {
		p.Limit = 100
	}
}

// Offset menghitung offset SQL dari page & limit
func (p PaginationRequest) Offset() int {
	return (p.Page - 1) * p.Limit
}

// ErrorResponse adalah format error standar API
type ErrorResponse struct {
	Error string `json:"error" example:"data tidak ditemukan"`
}
