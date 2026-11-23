package service

import (
	"context"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/repository"

	"github.com/google/uuid"
)

// defaultAudience dipakai jika audiens pengumuman tidak diisi
const defaultAudience = "Semua"

// AnnouncementService defines the announcement service interface
type AnnouncementService interface {
	Create(ctx context.Context, req domain.CreateAnnouncementRequest) (*domain.Announcement, error)
	GetByID(ctx context.Context, id string) (*domain.Announcement, error)
	Update(ctx context.Context, id string, req domain.UpdateAnnouncementRequest) (*domain.Announcement, error)
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, req domain.ListAnnouncementsRequest) (*domain.ListAnnouncementsResponse, error)
}

type announcementService struct {
	repo repository.AnnouncementRepository
}

// NewAnnouncementService creates a new announcement service
func NewAnnouncementService(repo repository.AnnouncementRepository) AnnouncementService {
	return &announcementService{repo: repo}
}

// Create creates a new announcement
func (s *announcementService) Create(ctx context.Context, req domain.CreateAnnouncementRequest) (*domain.Announcement, error) {
	now := time.Now()
	announcement := &domain.Announcement{
		ID:          uuid.New(),
		SchoolID:    req.SchoolID,
		Title:       req.Title,
		Body:        req.Body,
		Audience:    req.Audience,
		PublishedAt: now,
		CreatedAt:   now,
		UpdatedAt:   now,
	}
	if announcement.Audience == "" {
		announcement.Audience = defaultAudience
	}
	if req.PublishedAt != nil {
		announcement.PublishedAt = *req.PublishedAt
	}

	if err := s.repo.Create(ctx, announcement); err != nil {
		return nil, err
	}
	return announcement, nil
}

// GetByID retrieves an announcement by ID
func (s *announcementService) GetByID(ctx context.Context, id string) (*domain.Announcement, error) {
	announcementID, err := parseUUID(id, "announcement id")
	if err != nil {
		return nil, err
	}
	return s.repo.GetByID(ctx, announcementID)
}

// Update updates an announcement
func (s *announcementService) Update(ctx context.Context, id string, req domain.UpdateAnnouncementRequest) (*domain.Announcement, error) {
	announcementID, err := parseUUID(id, "announcement id")
	if err != nil {
		return nil, err
	}

	announcement, err := s.repo.GetByID(ctx, announcementID)
	if err != nil {
		return nil, err
	}

	if req.Title != nil {
		announcement.Title = *req.Title
	}
	if req.Body != nil {
		announcement.Body = *req.Body
	}
	if req.Audience != nil {
		announcement.Audience = *req.Audience
	}
	if req.PublishedAt != nil {
		announcement.PublishedAt = *req.PublishedAt
	}

	if err := s.repo.Update(ctx, announcement); err != nil {
		return nil, err
	}
	return announcement, nil
}

// Delete deletes an announcement
func (s *announcementService) Delete(ctx context.Context, id string) error {
	announcementID, err := parseUUID(id, "announcement id")
	if err != nil {
		return err
	}
	return s.repo.Delete(ctx, announcementID)
}

// List retrieves announcements with pagination
func (s *announcementService) List(ctx context.Context, req domain.ListAnnouncementsRequest) (*domain.ListAnnouncementsResponse, error) {
	req.Normalize()
	if err := validateOptionalUUID(req.SchoolID, "school_id"); err != nil {
		return nil, err
	}

	announcements, total, err := s.repo.List(ctx, req)
	if err != nil {
		return nil, err
	}
	if announcements == nil {
		announcements = []domain.Announcement{}
	}

	return &domain.ListAnnouncementsResponse{
		Announcements: announcements,
		Total:         total,
		Page:          req.Page,
		Limit:         req.Limit,
	}, nil
}
