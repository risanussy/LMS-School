package domain

import (
	"time"

	"github.com/google/uuid"
)

// Status invoice
const (
	InvoiceStatusPaid    = "Lunas"
	InvoiceStatusUnpaid  = "Belum Bayar"
	InvoiceStatusOverdue = "Tunggakan"
)

// Invoice represents a tuition / finance invoice
type Invoice struct {
	ID            uuid.UUID  `json:"id" db:"id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	SchoolID      uuid.UUID  `json:"school_id" db:"school_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	StudentID     uuid.UUID  `json:"student_id" db:"student_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	Title         string     `json:"title" db:"title" example:"SPP Januari 2026"`
	Amount        float64    `json:"amount" db:"amount" example:"500000"`
	DueDate       *time.Time `json:"due_date,omitempty" db:"due_date" example:"2026-01-10T00:00:00Z"`
	Status        string     `json:"status" db:"status" enums:"Lunas,Belum Bayar,Tunggakan" example:"Belum Bayar"`
	PaymentMethod *string    `json:"payment_method,omitempty" db:"payment_method" example:"Transfer Bank"`
	PaidAt        *time.Time `json:"paid_at,omitempty" db:"paid_at" example:"2026-01-05T09:00:00Z"`
	AutoRecorded  bool       `json:"auto_recorded" db:"auto_recorded" example:"false"`
	CreatedAt     time.Time  `json:"created_at" db:"created_at" example:"2024-01-15T10:30:00Z"`
	UpdatedAt     time.Time  `json:"updated_at" db:"updated_at" example:"2024-01-15T10:30:00Z"`
}

// CreateInvoiceRequest for creating a new invoice
type CreateInvoiceRequest struct {
	SchoolID  uuid.UUID `json:"school_id" binding:"required" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	StudentID uuid.UUID `json:"student_id" binding:"required" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	Title     string    `json:"title" binding:"required,min=1,max=200" example:"SPP Januari 2026"`
	Amount    float64   `json:"amount" binding:"gte=0" example:"500000"`
	DueDate   string    `json:"due_date,omitempty" example:"2026-01-10"` // format YYYY-MM-DD
	Status    string    `json:"status,omitempty" binding:"omitempty,oneof='Belum Bayar' Tunggakan Lunas" enums:"Lunas,Belum Bayar,Tunggakan" example:"Belum Bayar"`
}

// PayInvoiceRequest for paying an invoice
type PayInvoiceRequest struct {
	PaymentMethod string `json:"payment_method" binding:"required,min=1,max=50" example:"Transfer Bank"`
}

// ListInvoicesRequest for listing invoices with pagination
type ListInvoicesRequest struct {
	PaginationRequest
	SchoolID  string `form:"school_id,omitempty"`  // filter sekolah
	StudentID string `form:"student_id,omitempty"` // filter siswa
	Status    string `form:"status,omitempty" binding:"omitempty,oneof='Belum Bayar' Tunggakan Lunas"`
	Search    string `form:"search,omitempty"` // cari di judul
}

// ListInvoicesResponse for paginated list
type ListInvoicesResponse struct {
	Invoices []Invoice `json:"invoices"`
	Total    int64     `json:"total"`
	Page     int       `json:"page"`
	Limit    int       `json:"limit"`
}
