package repository

import (
	"context"

	"github.com/risanussy/lms-school/api/internal/domain"

	"github.com/jmoiron/sqlx"
)

// AttendanceRepository defines the interface for attendance data access
type AttendanceRepository interface {
	Create(ctx context.Context, attendance *domain.Attendance) error
	List(ctx context.Context, req domain.ListAttendancesRequest) ([]domain.Attendance, int64, error)
}

type attendanceRepository struct {
	db *sqlx.DB
}

// NewAttendanceRepository creates a new attendance repository
func NewAttendanceRepository(db *sqlx.DB) AttendanceRepository {
	return &attendanceRepository{db: db}
}

// Create inserts a new attendance record (unik per siswa per tanggal)
func (r *attendanceRepository) Create(ctx context.Context, attendance *domain.Attendance) error {
	query := `
		INSERT INTO attendances (id, school_id, student_id, class_id, date, status, method, notes, created_at, updated_at)
		VALUES (:id, :school_id, :student_id, :class_id, :date, :status, :method, :notes, :created_at, :updated_at)
	`

	if _, err := r.db.NamedExecContext(ctx, query, attendance); err != nil {
		return mapError(err, "failed to create attendance")
	}
	return nil
}

// List retrieves attendances with pagination and filters
func (r *attendanceRepository) List(ctx context.Context, req domain.ListAttendancesRequest) ([]domain.Attendance, int64, error) {
	var attendances []domain.Attendance
	f := &filterBuilder{}

	if req.SchoolID != "" {
		f.add("school_id = $%[1]d", req.SchoolID)
	}
	if req.ClassID != "" {
		f.add("class_id = $%[1]d", req.ClassID)
	}
	if req.StudentID != "" {
		f.add("student_id = $%[1]d", req.StudentID)
	}
	if req.Date != "" {
		f.add("date = $%[1]d", req.Date)
	}
	if req.Status != "" {
		f.add("status = $%[1]d", req.Status)
	}

	total, err := listPaged(ctx, r.db, &attendances, "attendances", f, "date DESC, created_at DESC", req.Limit, req.Offset())
	if err != nil {
		return nil, 0, err
	}
	return attendances, total, nil
}
