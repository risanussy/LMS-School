package domain

import (
	"time"

	"github.com/google/uuid"
)

// Announcement represents a school announcement
type Announcement struct {
	ID          uuid.UUID `json:"id" db:"id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	SchoolID    uuid.UUID `json:"school_id" db:"school_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	Title       string    `json:"title" db:"title" example:"Libur Semester Ganjil"`
	Body        string    `json:"body" db:"body" example:"Libur dimulai tanggal 20 Desember."`
	Audience    string    `json:"audience" db:"audience" example:"Semua"`
	PublishedAt time.Time `json:"published_at" db:"published_at" example:"2024-01-15T10:30:00Z"`
	CreatedAt   time.Time `json:"created_at" db:"created_at" example:"2024-01-15T10:30:00Z"`
	UpdatedAt   time.Time `json:"updated_at" db:"updated_at" example:"2024-01-15T10:30:00Z"`
}

// CreateAnnouncementRequest for creating a new announcement
type CreateAnnouncementRequest struct {
	SchoolID    uuid.UUID  `json:"school_id" binding:"required" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	Title       string     `json:"title" binding:"required,min=1,max=255" example:"Libur Semester Ganjil"`
	Body        string     `json:"body" binding:"required,min=1" example:"Libur dimulai tanggal 20 Desember."`
	Audience    string     `json:"audience,omitempty" binding:"omitempty,max=50" example:"Semua"`
	PublishedAt *time.Time `json:"published_at,omitempty" example:"2024-01-15T10:30:00Z"`
}

// UpdateAnnouncementRequest for updating an announcement (semua field opsional)
type UpdateAnnouncementRequest struct {
	Title       *string    `json:"title,omitempty" binding:"omitempty,min=1,max=255" example:"Libur Semester Ganjil"`
	Body        *string    `json:"body,omitempty" binding:"omitempty,min=1" example:"Libur dimulai tanggal 20 Desember."`
	Audience    *string    `json:"audience,omitempty" binding:"omitempty,min=1,max=50" example:"Semua"`
	PublishedAt *time.Time `json:"published_at,omitempty" example:"2024-01-15T10:30:00Z"`
}

// ListAnnouncementsRequest for listing announcements with pagination
type ListAnnouncementsRequest struct {
	PaginationRequest
	SchoolID string `form:"school_id,omitempty"` // filter sekolah
	Audience string `form:"audience,omitempty"`  // filter audiens
	Search   string `form:"search,omitempty"`    // cari di judul
}

// ListAnnouncementsResponse for paginated list
type ListAnnouncementsResponse struct {
	Announcements []Announcement `json:"announcements"`
	Total         int64          `json:"total"`
	Page          int            `json:"page"`
	Limit         int            `json:"limit"`
}
