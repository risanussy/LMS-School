package repository

import (
	"context"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"

	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
)

// StudentRepository defines the interface for student data access
type StudentRepository interface {
	Create(ctx context.Context, student *domain.Student) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Student, error)
	Update(ctx context.Context, student *domain.Student) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, req domain.ListStudentsRequest) ([]domain.Student, int64, error)
}

type studentRepository struct {
	db *sqlx.DB
}

// NewStudentRepository creates a new student repository
func NewStudentRepository(db *sqlx.DB) StudentRepository {
	return &studentRepository{db: db}
}

// Create inserts a new student
func (r *studentRepository) Create(ctx context.Context, student *domain.Student) error {
	query := `
		INSERT INTO students (id, school_id, user_id, class_id, parent_user_id, nis, full_name, status, created_at, updated_at)
		VALUES (:id, :school_id, :user_id, :class_id, :parent_user_id, :nis, :full_name, :status, :created_at, :updated_at)
	`

	if _, err := r.db.NamedExecContext(ctx, query, student); err != nil {
		return mapError(err, "failed to create student")
	}
	return nil
}

// GetByID retrieves a student by ID
func (r *studentRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.Student, error) {
	var student domain.Student
	if err := r.db.GetContext(ctx, &student, `SELECT * FROM students WHERE id = $1`, id); err != nil {
		return nil, mapError(err, "student")
	}
	return &student, nil
}

// Update updates a student
func (r *studentRepository) Update(ctx context.Context, student *domain.Student) error {
	student.UpdatedAt = time.Now()

	query := `
		UPDATE students
		SET user_id = :user_id, class_id = :class_id, parent_user_id = :parent_user_id,
		    nis = :nis, full_name = :full_name, status = :status, updated_at = :updated_at
		WHERE id = :id
	`

	result, err := r.db.NamedExecContext(ctx, query, student)
	if err != nil {
		return mapError(err, "failed to update student")
	}
	return checkAffected(result, "student")
}

// Delete deletes a student
func (r *studentRepository) Delete(ctx context.Context, id uuid.UUID) error {
	result, err := r.db.ExecContext(ctx, `DELETE FROM students WHERE id = $1`, id)
	if err != nil {
		return mapError(err, "failed to delete student")
	}
	return checkAffected(result, "student")
}

// List retrieves students with pagination and school_id/class_id/search filters
func (r *studentRepository) List(ctx context.Context, req domain.ListStudentsRequest) ([]domain.Student, int64, error) {
	var students []domain.Student
	f := &filterBuilder{}

	if req.SchoolID != "" {
		f.add("school_id = $%[1]d", req.SchoolID)
	}
	if req.ClassID != "" {
		f.add("class_id = $%[1]d", req.ClassID)
	}
	if req.Search != "" {
		f.add("(full_name ILIKE $%[1]d OR nis ILIKE $%[1]d)", "%"+req.Search+"%")
	}

	total, err := listPaged(ctx, r.db, &students, "students", f, "full_name ASC", req.Limit, req.Offset())
	if err != nil {
		return nil, 0, err
	}
	return students, total, nil
}
