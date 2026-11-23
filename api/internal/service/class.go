package service

import (
	"context"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/repository"

	"github.com/google/uuid"
)

// defaultAcademicYear dipakai jika tahun ajaran tidak diisi
const defaultAcademicYear = "2025/2026"

// ClassService defines the class service interface
type ClassService interface {
	Create(ctx context.Context, req domain.CreateClassRequest) (*domain.Class, error)
	GetByID(ctx context.Context, id string) (*domain.Class, error)
	Update(ctx context.Context, id string, req domain.UpdateClassRequest) (*domain.Class, error)
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, req domain.ListClassesRequest) (*domain.ListClassesResponse, error)
}

type classService struct {
	repo repository.ClassRepository
}

// NewClassService creates a new class service
func NewClassService(repo repository.ClassRepository) ClassService {
	return &classService{repo: repo}
}

// Create creates a new class
func (s *classService) Create(ctx context.Context, req domain.CreateClassRequest) (*domain.Class, error) {
	now := time.Now()
	class := &domain.Class{
		ID:                uuid.New(),
		SchoolID:          req.SchoolID,
		Name:              req.Name,
		GradeLevel:        req.GradeLevel,
		HomeroomTeacherID: req.HomeroomTeacherID,
		AcademicYear:      req.AcademicYear,
		CreatedAt:         now,
		UpdatedAt:         now,
	}
	if class.AcademicYear == "" {
		class.AcademicYear = defaultAcademicYear
	}

	if err := s.repo.Create(ctx, class); err != nil {
		return nil, err
	}
	return class, nil
}

// GetByID retrieves a class by ID
func (s *classService) GetByID(ctx context.Context, id string) (*domain.Class, error) {
	classID, err := parseUUID(id, "class id")
	if err != nil {
		return nil, err
	}
	return s.repo.GetByID(ctx, classID)
}

// Update updates a class
func (s *classService) Update(ctx context.Context, id string, req domain.UpdateClassRequest) (*domain.Class, error) {
	classID, err := parseUUID(id, "class id")
	if err != nil {
		return nil, err
	}

	class, err := s.repo.GetByID(ctx, classID)
	if err != nil {
		return nil, err
	}

	if req.Name != nil {
		class.Name = *req.Name
	}
	if req.GradeLevel != nil {
		class.GradeLevel = req.GradeLevel
	}
	if req.HomeroomTeacherID != nil {
		class.HomeroomTeacherID = req.HomeroomTeacherID
	}
	if req.AcademicYear != nil {
		class.AcademicYear = *req.AcademicYear
	}

	if err := s.repo.Update(ctx, class); err != nil {
		return nil, err
	}
	return class, nil
}

// Delete deletes a class
func (s *classService) Delete(ctx context.Context, id string) error {
	classID, err := parseUUID(id, "class id")
	if err != nil {
		return err
	}
	return s.repo.Delete(ctx, classID)
}

// List retrieves classes with pagination
func (s *classService) List(ctx context.Context, req domain.ListClassesRequest) (*domain.ListClassesResponse, error) {
	req.Normalize()
	if err := validateOptionalUUID(req.SchoolID, "school_id"); err != nil {
		return nil, err
	}

	classes, total, err := s.repo.List(ctx, req)
	if err != nil {
		return nil, err
	}
	if classes == nil {
		classes = []domain.Class{}
	}

	return &domain.ListClassesResponse{
		Classes: classes,
		Total:   total,
		Page:    req.Page,
		Limit:   req.Limit,
	}, nil
}
