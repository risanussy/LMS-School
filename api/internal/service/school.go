package service

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/repository"

	"github.com/google/uuid"
)

// Data sekolah demo untuk seeding
const (
	demoSchoolCode = "DEMO-AKSARA"
	demoSchoolName = "Sekolah Demo Aksara"
)

// SchoolService defines the school service interface
type SchoolService interface {
	Create(ctx context.Context, req domain.CreateSchoolRequest) (*domain.School, error)
	GetByID(ctx context.Context, id string) (*domain.School, error)
	Update(ctx context.Context, id string, req domain.UpdateSchoolRequest) (*domain.School, error)
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, req domain.ListSchoolsRequest) (*domain.ListSchoolsResponse, error)
	EnsureDemo(ctx context.Context) (*domain.School, error)
}

type schoolService struct {
	repo repository.SchoolRepository
}

// NewSchoolService creates a new school service
func NewSchoolService(repo repository.SchoolRepository) SchoolService {
	return &schoolService{repo: repo}
}

// Create creates a new school
func (s *schoolService) Create(ctx context.Context, req domain.CreateSchoolRequest) (*domain.School, error) {
	now := time.Now()
	school := &domain.School{
		ID:        uuid.New(),
		Name:      req.Name,
		Code:      req.Code,
		Address:   req.Address,
		IsActive:  true,
		CreatedAt: now,
		UpdatedAt: now,
	}
	if req.IsActive != nil {
		school.IsActive = *req.IsActive
	}

	if err := s.repo.Create(ctx, school); err != nil {
		return nil, err
	}
	return school, nil
}

// GetByID retrieves a school by ID
func (s *schoolService) GetByID(ctx context.Context, id string) (*domain.School, error) {
	schoolID, err := parseUUID(id, "school id")
	if err != nil {
		return nil, err
	}
	return s.repo.GetByID(ctx, schoolID)
}

// Update updates a school
func (s *schoolService) Update(ctx context.Context, id string, req domain.UpdateSchoolRequest) (*domain.School, error) {
	schoolID, err := parseUUID(id, "school id")
	if err != nil {
		return nil, err
	}

	school, err := s.repo.GetByID(ctx, schoolID)
	if err != nil {
		return nil, err
	}

	if req.Name != nil {
		school.Name = *req.Name
	}
	if req.Code != nil {
		school.Code = *req.Code
	}
	if req.Address != nil {
		school.Address = req.Address
	}
	if req.IsActive != nil {
		school.IsActive = *req.IsActive
	}

	if err := s.repo.Update(ctx, school); err != nil {
		return nil, err
	}
	return school, nil
}

// Delete deletes a school
func (s *schoolService) Delete(ctx context.Context, id string) error {
	schoolID, err := parseUUID(id, "school id")
	if err != nil {
		return err
	}
	return s.repo.Delete(ctx, schoolID)
}

// List retrieves schools with pagination
func (s *schoolService) List(ctx context.Context, req domain.ListSchoolsRequest) (*domain.ListSchoolsResponse, error) {
	req.Normalize()

	schools, total, err := s.repo.List(ctx, req)
	if err != nil {
		return nil, err
	}
	if schools == nil {
		schools = []domain.School{}
	}

	return &domain.ListSchoolsResponse{
		Schools: schools,
		Total:   total,
		Page:    req.Page,
		Limit:   req.Limit,
	}, nil
}

// EnsureDemo mengambil sekolah demo, atau membuatnya jika belum ada (untuk seeding)
func (s *schoolService) EnsureDemo(ctx context.Context) (*domain.School, error) {
	school, err := s.repo.GetByCode(ctx, demoSchoolCode)
	if err == nil {
		return school, nil
	}
	if !errors.Is(err, domain.ErrNotFound) {
		return nil, fmt.Errorf("failed to get demo school: %w", err)
	}

	address := "Jl. Pendidikan No. 1, Jakarta"
	return s.Create(ctx, domain.CreateSchoolRequest{
		Name:    demoSchoolName,
		Code:    demoSchoolCode,
		Address: &address,
	})
}
