package repository

import (
	"context"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"

	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
)

// InvoiceRepository defines the interface for invoice data access
type InvoiceRepository interface {
	Create(ctx context.Context, invoice *domain.Invoice) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Invoice, error)
	Update(ctx context.Context, invoice *domain.Invoice) error
	List(ctx context.Context, req domain.ListInvoicesRequest) ([]domain.Invoice, int64, error)
}

type invoiceRepository struct {
	db *sqlx.DB
}

// NewInvoiceRepository creates a new invoice repository
func NewInvoiceRepository(db *sqlx.DB) InvoiceRepository {
	return &invoiceRepository{db: db}
}

// Create inserts a new invoice
func (r *invoiceRepository) Create(ctx context.Context, invoice *domain.Invoice) error {
	query := `
		INSERT INTO invoices (id, school_id, student_id, title, amount, due_date, status,
		                      payment_method, paid_at, auto_recorded, created_at, updated_at)
		VALUES (:id, :school_id, :student_id, :title, :amount, :due_date, :status,
		        :payment_method, :paid_at, :auto_recorded, :created_at, :updated_at)
	`

	if _, err := r.db.NamedExecContext(ctx, query, invoice); err != nil {
		return mapError(err, "failed to create invoice")
	}
	return nil
}

// GetByID retrieves an invoice by ID
func (r *invoiceRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.Invoice, error) {
	var invoice domain.Invoice
	if err := r.db.GetContext(ctx, &invoice, `SELECT * FROM invoices WHERE id = $1`, id); err != nil {
		return nil, mapError(err, "invoice")
	}
	return &invoice, nil
}

// Update updates an invoice (dipakai untuk pembayaran)
func (r *invoiceRepository) Update(ctx context.Context, invoice *domain.Invoice) error {
	invoice.UpdatedAt = time.Now()

	query := `
		UPDATE invoices
		SET title = :title, amount = :amount, due_date = :due_date, status = :status,
		    payment_method = :payment_method, paid_at = :paid_at, auto_recorded = :auto_recorded,
		    updated_at = :updated_at
		WHERE id = :id
	`

	result, err := r.db.NamedExecContext(ctx, query, invoice)
	if err != nil {
		return mapError(err, "failed to update invoice")
	}
	return checkAffected(result, "invoice")
}

// List retrieves invoices with pagination and filters
func (r *invoiceRepository) List(ctx context.Context, req domain.ListInvoicesRequest) ([]domain.Invoice, int64, error) {
	var invoices []domain.Invoice
	f := &filterBuilder{}

	if req.SchoolID != "" {
		f.add("school_id = $%[1]d", req.SchoolID)
	}
	if req.StudentID != "" {
		f.add("student_id = $%[1]d", req.StudentID)
	}
	if req.Status != "" {
		f.add("status = $%[1]d", req.Status)
	}
	if req.Search != "" {
		f.add("title ILIKE $%[1]d", "%"+req.Search+"%")
	}

	total, err := listPaged(ctx, r.db, &invoices, "invoices", f, "created_at DESC", req.Limit, req.Offset())
	if err != nil {
		return nil, 0, err
	}
	return invoices, total, nil
}
