package service

import (
	"context"
	"fmt"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/repository"

	"github.com/google/uuid"
)

// InvoiceService defines the invoice service interface
type InvoiceService interface {
	Create(ctx context.Context, req domain.CreateInvoiceRequest) (*domain.Invoice, error)
	GetByID(ctx context.Context, id string) (*domain.Invoice, error)
	Pay(ctx context.Context, id string, req domain.PayInvoiceRequest) (*domain.Invoice, error)
	List(ctx context.Context, req domain.ListInvoicesRequest) (*domain.ListInvoicesResponse, error)
}

type invoiceService struct {
	repo repository.InvoiceRepository
}

// NewInvoiceService creates a new invoice service
func NewInvoiceService(repo repository.InvoiceRepository) InvoiceService {
	return &invoiceService{repo: repo}
}

// Create creates a new invoice
func (s *invoiceService) Create(ctx context.Context, req domain.CreateInvoiceRequest) (*domain.Invoice, error) {
	now := time.Now()
	invoice := &domain.Invoice{
		ID:        uuid.New(),
		SchoolID:  req.SchoolID,
		StudentID: req.StudentID,
		Title:     req.Title,
		Amount:    req.Amount,
		Status:    req.Status,
		CreatedAt: now,
		UpdatedAt: now,
	}
	if invoice.Status == "" {
		invoice.Status = domain.InvoiceStatusUnpaid
	}

	if req.DueDate != "" {
		due, err := domain.ParseDate(req.DueDate)
		if err != nil {
			return nil, err
		}
		invoice.DueDate = &due
	}

	// Invoice yang dibuat langsung Lunas dianggap dibayar sekarang
	if invoice.Status == domain.InvoiceStatusPaid {
		invoice.PaidAt = &now
	}

	if err := s.repo.Create(ctx, invoice); err != nil {
		return nil, err
	}
	return invoice, nil
}

// GetByID retrieves an invoice by ID
func (s *invoiceService) GetByID(ctx context.Context, id string) (*domain.Invoice, error) {
	invoiceID, err := parseUUID(id, "invoice id")
	if err != nil {
		return nil, err
	}
	return s.repo.GetByID(ctx, invoiceID)
}

// Pay menandai invoice Lunas, mengisi paid_at, dan auto_recorded = true
func (s *invoiceService) Pay(ctx context.Context, id string, req domain.PayInvoiceRequest) (*domain.Invoice, error) {
	invoiceID, err := parseUUID(id, "invoice id")
	if err != nil {
		return nil, err
	}

	invoice, err := s.repo.GetByID(ctx, invoiceID)
	if err != nil {
		return nil, err
	}

	if invoice.Status == domain.InvoiceStatusPaid {
		return nil, fmt.Errorf("invoice sudah lunas: %w", domain.ErrConflict)
	}

	now := time.Now()
	method := req.PaymentMethod
	invoice.Status = domain.InvoiceStatusPaid
	invoice.PaymentMethod = &method
	invoice.PaidAt = &now
	invoice.AutoRecorded = true

	if err := s.repo.Update(ctx, invoice); err != nil {
		return nil, err
	}
	return invoice, nil
}

// List retrieves invoices with pagination
func (s *invoiceService) List(ctx context.Context, req domain.ListInvoicesRequest) (*domain.ListInvoicesResponse, error) {
	req.Normalize()
	if err := validateOptionalUUID(req.SchoolID, "school_id"); err != nil {
		return nil, err
	}
	if err := validateOptionalUUID(req.StudentID, "student_id"); err != nil {
		return nil, err
	}

	invoices, total, err := s.repo.List(ctx, req)
	if err != nil {
		return nil, err
	}
	if invoices == nil {
		invoices = []domain.Invoice{}
	}

	return &domain.ListInvoicesResponse{
		Invoices: invoices,
		Total:    total,
		Page:     req.Page,
		Limit:    req.Limit,
	}, nil
}
