package service

import (
	"context"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/repository"

	"github.com/google/uuid"
)

// StudentService defines the student service interface
type StudentService interface {
	Create(ctx context.Context, req domain.CreateStudentRequest) (*domain.Student, error)
	GetByID(ctx context.Context, id string) (*domain.Student, error)
	Update(ctx context.Context, id string, req domain.UpdateStudentRequest) (*domain.Student, error)
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, req domain.ListStudentsRequest) (*domain.ListStudentsResponse, error)
}

type studentService struct {
	repo repository.StudentRepository
}

// NewStudentService creates a new student service
func NewStudentService(repo repository.StudentRepository) StudentService {
	return &studentService{repo: repo}
}

// Create creates a new student
func (s *studentService) Create(ctx context.Context, req domain.CreateStudentRequest) (*domain.Student, error) {
	now := time.Now()
	student := &domain.Student{
		ID:           uuid.New(),
		SchoolID:     req.SchoolID,
		UserID:       req.UserID,
		ClassID:      req.ClassID,
		ParentUserID: req.ParentUserID,
		NIS:          req.NIS,
		FullName:     req.FullName,
		Status:       req.Status,
		CreatedAt:    now,
		UpdatedAt:    now,
	}
	if student.Status == "" {
		student.Status = domain.StudentStatusActive
	}

	if err := s.repo.Create(ctx, student); err != nil {
		return nil, err
	}
	return student, nil
}

// GetByID retrieves a student by ID
func (s *studentService) GetByID(ctx context.Context, id string) (*domain.Student, error) {
	studentID, err := parseUUID(id, "student id")
	if err != nil {
		return nil, err
	}
	return s.repo.GetByID(ctx, studentID)
}

// Update updates a student
func (s *studentService) Update(ctx context.Context, id string, req domain.UpdateStudentRequest) (*domain.Student, error) {
	studentID, err := parseUUID(id, "student id")
	if err != nil {
		return nil, err
	}

	student, err := s.repo.GetByID(ctx, studentID)
	if err != nil {
		return nil, err
	}

	if req.UserID != nil {
		student.UserID = req.UserID
	}
	if req.ClassID != nil {
		student.ClassID = req.ClassID
	}
	if req.ParentUserID != nil {
		student.ParentUserID = req.ParentUserID
	}
	if req.NIS != nil {
		student.NIS = *req.NIS
	}
	if req.FullName != nil {
		student.FullName = *req.FullName
	}
	if req.Status != nil {
		student.Status = *req.Status
	}

	if err := s.repo.Update(ctx, student); err != nil {
		return nil, err
	}
	return student, nil
}

// Delete deletes a student
func (s *studentService) Delete(ctx context.Context, id string) error {
	studentID, err := parseUUID(id, "student id")
	if err != nil {
		return err
	}
	return s.repo.Delete(ctx, studentID)
}

// List retrieves students with pagination and filters
func (s *studentService) List(ctx context.Context, req domain.ListStudentsRequest) (*domain.ListStudentsResponse, error) {
	req.Normalize()
	if err := validateOptionalUUID(req.SchoolID, "school_id"); err != nil {
		return nil, err
	}
	if err := validateOptionalUUID(req.ClassID, "class_id"); err != nil {
		return nil, err
	}

	students, total, err := s.repo.List(ctx, req)
	if err != nil {
		return nil, err
	}
	if students == nil {
		students = []domain.Student{}
	}

	return &domain.ListStudentsResponse{
		Students: students,
		Total:    total,
		Page:     req.Page,
		Limit:    req.Limit,
	}, nil
}
