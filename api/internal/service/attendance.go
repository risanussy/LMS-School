package service

import (
	"context"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/repository"

	"github.com/google/uuid"
)

// AttendanceService defines the attendance service interface
type AttendanceService interface {
	Create(ctx context.Context, req domain.CreateAttendanceRequest) (*domain.Attendance, error)
	List(ctx context.Context, req domain.ListAttendancesRequest) (*domain.ListAttendancesResponse, error)
}

type attendanceService struct {
	repo repository.AttendanceRepository
}

// NewAttendanceService creates a new attendance service
func NewAttendanceService(repo repository.AttendanceRepository) AttendanceService {
	return &attendanceService{repo: repo}
}

// Create records a new attendance entry
func (s *attendanceService) Create(ctx context.Context, req domain.CreateAttendanceRequest) (*domain.Attendance, error) {
	now := time.Now()
	attendance := &domain.Attendance{
		ID:        uuid.New(),
		SchoolID:  req.SchoolID,
		StudentID: req.StudentID,
		ClassID:   req.ClassID,
		Date:      time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC),
		Status:    req.Status,
		Method:    req.Method,
		Notes:     req.Notes,
		CreatedAt: now,
		UpdatedAt: now,
	}
	if attendance.Status == "" {
		attendance.Status = domain.AttendanceStatusPresent
	}
	if attendance.Method == "" {
		attendance.Method = domain.AttendanceMethodManual
	}

	if req.Date != "" {
		date, err := domain.ParseDate(req.Date)
		if err != nil {
			return nil, err
		}
		attendance.Date = date
	}

	if err := s.repo.Create(ctx, attendance); err != nil {
		return nil, err
	}
	return attendance, nil
}

// List retrieves attendances with pagination
func (s *attendanceService) List(ctx context.Context, req domain.ListAttendancesRequest) (*domain.ListAttendancesResponse, error) {
	req.Normalize()
	if err := validateOptionalUUID(req.SchoolID, "school_id"); err != nil {
		return nil, err
	}
	if err := validateOptionalUUID(req.ClassID, "class_id"); err != nil {
		return nil, err
	}
	if err := validateOptionalUUID(req.StudentID, "student_id"); err != nil {
		return nil, err
	}
	if req.Date != "" {
		if _, err := domain.ParseDate(req.Date); err != nil {
			return nil, err
		}
	}

	attendances, total, err := s.repo.List(ctx, req)
	if err != nil {
		return nil, err
	}
	if attendances == nil {
		attendances = []domain.Attendance{}
	}

	return &domain.ListAttendancesResponse{
		Attendances: attendances,
		Total:       total,
		Page:        req.Page,
		Limit:       req.Limit,
	}, nil
}
