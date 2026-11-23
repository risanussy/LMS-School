package repository

import (
	"context"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"

	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
)

// SchoolRepository defines the interface for school data access
type SchoolRepository interface {
	Create(ctx context.Context, school *domain.School) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.School, error)
	GetByCode(ctx context.Context, code string) (*domain.School, error)
	Update(ctx context.Context, school *domain.School) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, req domain.ListSchoolsRequest) ([]domain.School, int64, error)
}

type schoolRepository struct {
	db *sqlx.DB
}

// NewSchoolRepository creates a new school repository
func NewSchoolRepository(db *sqlx.DB) SchoolRepository {
	return &schoolRepository{db: db}
}

// Create inserts a new school
func (r *schoolRepository) Create(ctx context.Context, school *domain.School) error {
	query := `
		INSERT INTO schools (id, name, code, address, is_active, created_at, updated_at)
		VALUES (:id, :name, :code, :address, :is_active, :created_at, :updated_at)
	`

	if _, err := r.db.NamedExecContext(ctx, query, school); err != nil {
		return mapError(err, "failed to create school")
	}
	return nil
}

// GetByID retrieves a school by ID
func (r *schoolRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.School, error) {
	var school domain.School
	if err := r.db.GetContext(ctx, &school, `SELECT * FROM schools WHERE id = $1`, id); err != nil {
		return nil, mapError(err, "school")
	}
	return &school, nil
}

// GetByCode retrieves a school by its unique code
func (r *schoolRepository) GetByCode(ctx context.Context, code string) (*domain.School, error) {
	var school domain.School
	if err := r.db.GetContext(ctx, &school, `SELECT * FROM schools WHERE code = $1`, code); err != nil {
		return nil, mapError(err, "school")
	}
	return &school, nil
}

// Update updates a school
func (r *schoolRepository) Update(ctx context.Context, school *domain.School) error {
	school.UpdatedAt = time.Now()

	query := `
		UPDATE schools
		SET name = :name, code = :code, address = :address, is_active = :is_active, updated_at = :updated_at
		WHERE id = :id
	`

	result, err := r.db.NamedExecContext(ctx, query, school)
	if err != nil {
		return mapError(err, "failed to update school")
	}
	return checkAffected(result, "school")
}

// Delete deletes a school
func (r *schoolRepository) Delete(ctx context.Context, id uuid.UUID) error {
	result, err := r.db.ExecContext(ctx, `DELETE FROM schools WHERE id = $1`, id)
	if err != nil {
		return mapError(err, "failed to delete school")
	}
	return checkAffected(result, "school")
}

// List retrieves schools with pagination and filters
func (r *schoolRepository) List(ctx context.Context, req domain.ListSchoolsRequest) ([]domain.School, int64, error) {
	var schools []domain.School
	f := &filterBuilder{}

	if req.IsActive != nil {
		f.add("is_active = $%[1]d", *req.IsActive)
	}
	if req.Search != "" {
		f.add("(name ILIKE $%[1]d OR code ILIKE $%[1]d)", "%"+req.Search+"%")
	}

	total, err := listPaged(ctx, r.db, &schools, "schools", f, "created_at DESC", req.Limit, req.Offset())
	if err != nil {
		return nil, 0, err
	}
	return schools, total, nil
}
