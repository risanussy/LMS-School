package repository

import (
	"context"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"

	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
)

// AnnouncementRepository defines the interface for announcement data access
type AnnouncementRepository interface {
	Create(ctx context.Context, announcement *domain.Announcement) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Announcement, error)
	Update(ctx context.Context, announcement *domain.Announcement) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, req domain.ListAnnouncementsRequest) ([]domain.Announcement, int64, error)
}

type announcementRepository struct {
	db *sqlx.DB
}

// NewAnnouncementRepository creates a new announcement repository
func NewAnnouncementRepository(db *sqlx.DB) AnnouncementRepository {
	return &announcementRepository{db: db}
}

// Create inserts a new announcement
func (r *announcementRepository) Create(ctx context.Context, announcement *domain.Announcement) error {
	query := `
		INSERT INTO announcements (id, school_id, title, body, audience, published_at, created_at, updated_at)
		VALUES (:id, :school_id, :title, :body, :audience, :published_at, :created_at, :updated_at)
	`

	if _, err := r.db.NamedExecContext(ctx, query, announcement); err != nil {
		return mapError(err, "failed to create announcement")
	}
	return nil
}

// GetByID retrieves an announcement by ID
func (r *announcementRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.Announcement, error) {
	var announcement domain.Announcement
	if err := r.db.GetContext(ctx, &announcement, `SELECT * FROM announcements WHERE id = $1`, id); err != nil {
		return nil, mapError(err, "announcement")
	}
	return &announcement, nil
}

// Update updates an announcement
func (r *announcementRepository) Update(ctx context.Context, announcement *domain.Announcement) error {
	announcement.UpdatedAt = time.Now()

	query := `
		UPDATE announcements
		SET title = :title, body = :body, audience = :audience, published_at = :published_at, updated_at = :updated_at
		WHERE id = :id
	`

	result, err := r.db.NamedExecContext(ctx, query, announcement)
	if err != nil {
		return mapError(err, "failed to update announcement")
	}
	return checkAffected(result, "announcement")
}

// Delete deletes an announcement
func (r *announcementRepository) Delete(ctx context.Context, id uuid.UUID) error {
	result, err := r.db.ExecContext(ctx, `DELETE FROM announcements WHERE id = $1`, id)
	if err != nil {
		return mapError(err, "failed to delete announcement")
	}
	return checkAffected(result, "announcement")
}

// List retrieves announcements with pagination and filters
func (r *announcementRepository) List(ctx context.Context, req domain.ListAnnouncementsRequest) ([]domain.Announcement, int64, error) {
	var announcements []domain.Announcement
	f := &filterBuilder{}

	if req.SchoolID != "" {
		f.add("school_id = $%[1]d", req.SchoolID)
	}
	if req.Audience != "" {
		f.add("audience = $%[1]d", req.Audience)
	}
	if req.Search != "" {
		f.add("title ILIKE $%[1]d", "%"+req.Search+"%")
	}

	total, err := listPaged(ctx, r.db, &announcements, "announcements", f, "published_at DESC", req.Limit, req.Offset())
	if err != nil {
		return nil, 0, err
	}
	return announcements, total, nil
}
