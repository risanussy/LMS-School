package repository

import (
	"context"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"

	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
)

// ClassRepository defines the interface for class data access
type ClassRepository interface {
	Create(ctx context.Context, class *domain.Class) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Class, error)
	Update(ctx context.Context, class *domain.Class) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, req domain.ListClassesRequest) ([]domain.Class, int64, error)
}

type classRepository struct {
	db *sqlx.DB
}

// NewClassRepository creates a new class repository
func NewClassRepository(db *sqlx.DB) ClassRepository {
	return &classRepository{db: db}
}

// Create inserts a new class
func (r *classRepository) Create(ctx context.Context, class *domain.Class) error {
	query := `
		INSERT INTO classes (id, school_id, name, grade_level, homeroom_teacher_id, academic_year, created_at, updated_at)
		VALUES (:id, :school_id, :name, :grade_level, :homeroom_teacher_id, :academic_year, :created_at, :updated_at)
	`

	if _, err := r.db.NamedExecContext(ctx, query, class); err != nil {
		return mapError(err, "failed to create class")
	}
	return nil
}

// GetByID retrieves a class by ID
func (r *classRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.Class, error) {
	var class domain.Class
	if err := r.db.GetContext(ctx, &class, `SELECT * FROM classes WHERE id = $1`, id); err != nil {
		return nil, mapError(err, "class")
	}
	return &class, nil
}

// Update updates a class
func (r *classRepository) Update(ctx context.Context, class *domain.Class) error {
	class.UpdatedAt = time.Now()

	query := `
		UPDATE classes
		SET name = :name, grade_level = :grade_level, homeroom_teacher_id = :homeroom_teacher_id,
		    academic_year = :academic_year, updated_at = :updated_at
		WHERE id = :id
	`

	result, err := r.db.NamedExecContext(ctx, query, class)
	if err != nil {
		return mapError(err, "failed to update class")
	}
	return checkAffected(result, "class")
}

// Delete deletes a class
func (r *classRepository) Delete(ctx context.Context, id uuid.UUID) error {
	result, err := r.db.ExecContext(ctx, `DELETE FROM classes WHERE id = $1`, id)
	if err != nil {
		return mapError(err, "failed to delete class")
	}
	return checkAffected(result, "class")
}

// List retrieves classes with pagination and filters
func (r *classRepository) List(ctx context.Context, req domain.ListClassesRequest) ([]domain.Class, int64, error) {
	var classes []domain.Class
	f := &filterBuilder{}

	if req.SchoolID != "" {
		f.add("school_id = $%[1]d", req.SchoolID)
	}
	if req.Search != "" {
		f.add("name ILIKE $%[1]d", "%"+req.Search+"%")
	}

	total, err := listPaged(ctx, r.db, &classes, "classes", f, "name ASC", req.Limit, req.Offset())
	if err != nil {
		return nil, 0, err
	}
	return classes, total, nil
}
